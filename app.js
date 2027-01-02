import { EXERCISES, OUTDOOR, GROUPS, MUSCLES, musclesOf } from './exercises.js';
import { pictoSvg } from './pictograms.js';
import { parseCents, fmtEur, centsInput, myPartFor, mergeExpenses, balances, settleEntries } from './expenses.js';
import { FLOW, CYCLE_COMPLAINTS, MEAL_COMPLAINTS, MEALS, normDay, hasEntry, PHASES, keyOf, parseKey, addDays, diffDays, todayKey, cycleInfo, dayStatus, analyze, rangeOf, buildXlsx, buildPdf, buildDoctorPdf, mealSuggestions, trainingByPhase, symptomMeal, symptomTime } from './diary.js';
import { GOALS, LEVELS, WEEKDAYS, generatePlan, recommend, exerciseTargets, fmtKg, e1rm, exerciseById, plateau } from './coach.js';
import * as db from './store.js';
import { estimateMeal, estimateRecipe, bmr, PAL, KCAL_GOALS, machineMet, strengthMet, outdoorMet, metKcal } from './nutrition.js';
import { RUN_TYPES, RACE_DISTS, distLabel, fmtPace, fmtDur, parseDur, runZones, zoneTarget, thresholdPace, thresholdHr, predictSec, hrBounds, buildRunPlan, planWeeks, parseTrack, decodePoly, zoneSeconds } from './run.js';
import { newRecipe, parseImport, parsePdf, scaleIngredient, baseServings, normalizeRecipe, groupsToText, textToGroups, stepsToText, textToSteps, shrinkImage as shrinkRecipeImage, buildRecipePdf, pdfFileName, recipeMinutes, recipeDiet, recipeHas, DIETS, AVOID, favList, stepWithAmounts, stepGroups, groupsFromOutline, ocrImages, parseRecipeText, buildShoppingList } from './recipes.js';

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PROFILE_COLORS = ['#C9AE86', '#C98F8A', '#8DA9B9', '#98B092', '#A99BBE', '#C69878'];
const ICON = {
  check: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  plus: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  info: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  play: '<svg class="ico" viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="M7 4.5v15l13-7.5z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  up: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  trash: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  back: '<svg class="ico" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  edit: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  grid: '<svg class="ico" viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><path d="M16.5 13.5v6M13.5 16.5h6"/></svg>',
  list: '<svg class="ico" viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>',
  clock: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/></svg>',
  star: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/></svg>',
  cook: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 11h16v2a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7zM8 7c0-1.5 1-1.5 1-3M12 7c0-1.5 1-1.5 1-3M16 7c0-1.5 1-1.5 1-3"/></svg>',
  lock: '<svg class="ico" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  users: '<svg class="ico" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/></svg>',
  cal: '<svg class="ico" viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>',
  upload: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 15v4h14v-4"/></svg>',
  flag: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
};

let timers = [];
function clearTimers() { timers.forEach(clearInterval); timers = []; }

// ---------- Hilfen ----------
// Persönliche Übungs-Einstellungen (pro Profil, werden mit dem Konto abgeglichen)
const isBwOnly = id => !!(db.setting('exBw') || {})[id];
function setBwOnly(id, on) { const m = { ...(db.setting('exBw') || {}) }; if (on) m[id] = true; else delete m[id]; db.setSetting('exBw', m); }
const favExIds = () => db.setting('exFav') || [];
const isFavEx = id => favExIds().includes(id);
function toggleFavEx(id) { const f = favExIds(); db.setSetting('exFav', f.includes(id) ? f.filter(x => x !== id) : [...f, id]); return !f.includes(id); }
const ex = id => { const e = exerciseById(id, db.customExercises()); return e && e.type !== 'cardio' && isBwOnly(id) ? { ...e, bwOnly: true } : e; };

// Pausenzeit: fest eingestellt (für alle oder einzelne Übungen) oder automatisch nach Ziel und Übung
const restCfg = () => db.setting('rest') || {};
function restFor(exObj, goal, level) { const c = restCfg(); return c.ex?.[exObj.id] || c.all || exerciseTargets(exObj, goal, level).rest; }
const allExercises = () => [...EXERCISES, ...db.customExercises()];
const todayIdx = (d = new Date()) => (d.getDay() + 6) % 7;
function startOfWeek(d = new Date()) {
  const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - todayIdx(x)); return x;
}
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const fmtDate = d => new Date(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
const fmtDateLong = d => new Date(d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
// Bild einer Übung: Piktogramm in der Farbe der Muskelgruppe.
// Eigene Übungen mit Foto zeigen das Foto.
function img(exObj, cls = '') {
  const color = GROUPS[exObj?.group]?.color || '#888';
  const inner = exObj?.photo ? `<img src="${esc(exObj.photo)}" alt="">` : pictoSvg(exObj);
  return `<span class="pic ${exObj?.photo ? 'own' : ''} ${cls}" style="--duo:${color}">${inner}</span>`;
}
const fmtSec = sec => `${Math.floor(sec / 60)}:${String(Math.round(sec) % 60).padStart(2, '0')}`;

// Einstellungen pro Gerät
const prefs = Object.assign({ restTimer: true }, JSON.parse(localStorage.getItem('gymlog.prefs') || '{}'));
const savePrefs = () => localStorage.setItem('gymlog.prefs', JSON.stringify(prefs));
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, 2200);
}
function setsSummary(sets, exObj) {
  if (!sets?.length) return '';
  if (exObj?.type === 'cardio') { const s = sets[0]; return `${s.min || 0} min${s.lvl ? ` · Stufe ${s.lvl}` : ''}`; }
  const w = Math.max(...sets.map(s => s.w || 0));
  const reps = sets.map(s => s.r || 0).join('/');
  if (exObj?.hold) return `${sets.length} × ${reps} s${w ? ` · +${fmtKg(w)} kg` : ''}`;
  if (exObj?.bwOnly || !w) return `${sets.length} × ${reps} · Eigengewicht`;
  return `${sets.length} × ${reps} · ${fmtKg(w)} kg`;
}
function goalOf() { const p = db.plan(); return { goal: p?.goal || 'fitness', level: p?.level || 'fortgeschritten' }; }

// ---------- Sheet ----------
function openSheet(html, onMount) {
  const s = $('#sheet');
  s.innerHTML = `<div class="sheet-body" role="dialog" aria-modal="true">${html}</div>`;
  s.hidden = false;
  document.body.style.overflow = 'hidden';
  // Schließen nur über X oder eigene Schaltflächen (data-close) – ein Tipp daneben schließt nichts,
  // damit angefangene Eingaben nicht verloren gehen
  s.onclick = e => { if (e.target.closest('[data-close]')) closeSheet(); };
  const body = $('.sheet-body', s);
  onMount?.(body);
  // Jedes Fenster bekommt ein X oben rechts, auch wenn es selbst keins mitbringt (auch nach Neuzeichnen)
  const ensureX = () => {
    if (!body.isConnected || $('.icon-btn[data-close], .sheet-x', body)) return;
    body.insertAdjacentHTML('afterbegin', `<button class="icon-btn sheet-x" data-close aria-label="Schließen">${ICON.x}</button>`);
  };
  ensureX();
  new MutationObserver(ensureX).observe(body, { childList: true });
}
function closeSheet() {
  const s = $('#sheet'); s.hidden = true; s.innerHTML = ''; document.body.style.overflow = '';
  clearInterval(closeSheet._anim);
}

// ---------- Router ----------
const routes = { home: renderHome, training: renderTraining, uebungen: renderUebungen, plan: renderPlan, fortschritt: renderFortschritt, tagebuch: renderTagebuch, essen: renderEssen, rezepte: renderRezepte, listen: renderListen };
function route() {
  clearTimers();
  closeSheet();
  if (needsLogin) { $('#tabbar').hidden = true; return renderLogin(); }
  if (!db.activeProfile()) { $('#tabbar').hidden = true; return renderWelcome(); }
  let name = (location.hash.replace('#/', '') || 'home').split('?')[0];
  const cycleOn = !!db.setting('diary'), mealsOn = mealsEnabled();
  if ((name === 'tagebuch' && !cycleOn) || (name === 'essen' && !mealsOn) || (name === 'rezepte' && !recipesEnabled()) || (name === 'listen' && !listsEnabled())) { name = 'home'; history.replaceState(null, '', '#/home'); }
  $('#tabbar a[data-tab="listen"]').hidden = !listsEnabled();
  $('#tabbar a[data-tab="tagebuch"]').hidden = !cycleOn;
  $('#tabbar a[data-tab="essen"]').hidden = !mealsOn;
  $('#tabbar a[data-tab="rezepte"]').hidden = !recipesEnabled();
  $('#tabbar').classList.toggle('many', $$('#tabbar a').filter(a => !a.hidden).length > 6);
  const fn = routes[name] || renderHome;
  $('#tabbar').hidden = name === 'training';
  applyTabOrder(); applyAccent();
  const tabName = name === 'uebungen' || name === 'fortschritt' ? 'plan' : name;
  $$('#tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === tabName));
  if (name !== 'training') stopRest();
  if (name !== route.last) window.scrollTo(0, 0);
  route.last = name;
  fn();
  const after = route.after; route.after = null; after?.();
}
window.addEventListener('hashchange', route);
const go = r => { if (location.hash === `#/${r}`) route(); else location.hash = `#/${r}`; };

// ---------- Login (nur mit Supabase) ----------
let needsLogin = false;
function renderLogin() {
  view.innerHTML = `
    <form class="welcome" id="loginForm" novalidate>
      <p class="eyebrow brand"><img src="icon.svg" alt="" width="28" height="28">Obelix</p>
      <h1 class="h-display big">Stärker<br><span class="lime">als letzte</span><br>Woche.</h1>
      <p class="muted">Melde dich an. Deine Daten sind privat und auf all deinen Geräten gleich.</p>
      <div class="field"><label for="lmail">E-Mail</label><input id="lmail" class="input" type="email" autocomplete="username" inputmode="email" placeholder="name@beispiel.de"></div>
      <div class="field"><label for="lpw">Passwort</label><input id="lpw" class="input" type="password" autocomplete="current-password"></div>
      <div class="err" id="lerr"></div>
      <button class="btn btn-lime btn-block" id="lgo" type="submit">Anmelden</button>
      <p class="small muted" style="margin:0">Kein Zugang? Konten werden nur vom Admin angelegt.</p>
    </form>`;
  $$('#loginForm input').forEach(i => i.oninput = () => $('#lerr').textContent = '');
  $('#loginForm').onsubmit = async ev => {
    ev.preventDefault();
    const mail = $('#lmail').value.trim(), pw = $('#lpw').value;
    if (!mail || !pw) { $('#lerr').textContent = 'Gib E-Mail und Passwort ein.'; return; }
    const b = $('#lgo'); b.textContent = 'Anmelden …'; b.disabled = true;
    try {
      await db.signIn(mail, pw);
      needsLogin = false;
      route();
    } catch (e) {
      $('#lerr').textContent = e.message;
      b.textContent = 'Anmelden'; b.disabled = false;
    }
  };
}

function updateSyncDot() {
  const a = $('#avatar'); if (!a) return;
  a.dataset.sync = db.cloudEnabled ? db.syncStatus() : '';
}
const SYNC_TEXT = { ok: 'Alles gespeichert und abgeglichen.', pending: 'Wird gerade hochgeladen …', offline: 'Offline – Änderungen sind auf dem Gerät gespeichert und werden hochgeladen, sobald Internet da ist.', error: 'Hochladen fehlgeschlagen. Wird beim nächsten Speichern erneut versucht.' };

// ---------- Willkommen / Profile ----------
function renderWelcome() {
  let color = PROFILE_COLORS[0];
  const locals = db.cloudEnabled ? db.localProfiles() : [];
  view.innerHTML = `
    <div class="welcome">
      <p class="eyebrow brand"><img src="icon.svg" alt="" width="28" height="28">Obelix</p>
      <h1 class="h-display big">Stärker<br><span class="lime">als letzte</span><br>Woche.</h1>
      ${locals.length ? `<p class="muted">Auf diesem Gerät gibt es schon Trainingsdaten. Übernimm sie in dein Konto oder starte neu.</p>
        <div class="profile-pick">${locals.map(p => `<button data-adopt="${p.id}"><span class="avatar" style="background:${p.color}">${esc(p.name[0]?.toUpperCase())}</span>${esc(p.name)}<span class="small muted" style="margin-left:auto">${p.count} Trainings übernehmen</span></button>`).join('')}</div>
        <p class="eyebrow" style="margin-top:8px">Oder neu starten</p>` : ''}
      <p class="muted">${db.cloudEnabled ? 'Wie sollen wir dich nennen?' : 'Leg ein Profil an. Jede Person bekommt eigene Pläne und Werte.'}</p>
      <div class="field"><label for="pname">Dein Name</label><input id="pname" class="input" placeholder="Dirk" maxlength="20" autocomplete="off"></div>
      <div class="swatches">${PROFILE_COLORS.map((c, i) => `<button data-c="${c}" class="${i ? '' : 'on'}" style="background:${c}" aria-label="Farbe ${i + 1}"></button>`).join('')}</div>
      <div class="err" id="perr"></div>
      <button class="btn btn-lime btn-block" id="pgo">Los geht's</button>
    </div>`;
  $$('[data-adopt]').forEach(b => b.onclick = () => {
    if (!confirm('Diese Trainingsdaten in dein Konto übernehmen?')) return;
    db.adoptLocalProfile(b.dataset.adopt); toast('Daten übernommen'); go('home');
  });
  $$('.swatches button').forEach(b => b.onclick = () => { color = b.dataset.c; $$('.swatches button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#pname').oninput = () => $('#perr').textContent = '';
  $('#pgo').onclick = () => {
    const n = $('#pname').value.trim();
    if (!n) { $('#perr').textContent = 'Gib einen Namen ein.'; return; }
    db.addProfile(n, color);
    go('home');
  };
}

function profileSheet() {
  const act = db.activeProfile();
  const cloud = db.cloudEnabled;
  openSheet(`
    <div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:10px"><p class="eyebrow" style="margin:0">Einstellungen</p><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    ${cloud ? `
    <div class="row" style="gap:12px;margin-bottom:6px"><span class="avatar" style="background:var(--lime)">${esc(act.name[0]?.toUpperCase())}</span><div><div class="h-display h-lg">${esc(act.name)}</div><div class="small muted">${esc(db.currentUser()?.email)}</div></div></div>
    <div class="info-box section" style="margin-top:12px"><b>${{ ok: 'Synchronisiert', pending: 'Wird gespeichert', offline: 'Offline', error: 'Fehler beim Hochladen' }[db.syncStatus()]}</b><br><span class="muted small">${SYNC_TEXT[db.syncStatus()]}</span></div>
    <button class="btn btn-ghost btn-block section" id="logout">Abmelden</button>
    <div class="err" id="lerr"></div>` : `
    <h2 class="h-display h-lg" style="margin-bottom:14px">Wer trainiert?</h2>
    <div class="profile-pick">
      ${db.profiles().map(p => `<button data-id="${p.id}"><span class="avatar" style="background:${p.id === act.id ? 'var(--lime)' : p.color}">${esc(p.name[0]?.toUpperCase())}</span>${esc(p.name)}${p.id === act.id ? '<span class="tag" style="margin-left:auto">aktiv</span>' : ''}</button>`).join('')}
    </div>
    <div class="section"><p class="eyebrow">Neues Profil</p>
      <div class="row"><input id="np" class="input" style="flex:1" placeholder="Name" maxlength="20" autocomplete="off"><button class="btn btn-sm" id="npadd">${ICON.plus}</button></div>
      <div class="err" id="nperr"></div>
    </div>`}
    <div class="section"><p class="eyebrow">App</p>
      <div class="stack">
        <button class="toggle-row" id="featBtn"><span><b>Funktionen</b><span class="small muted" style="display:block">${esc(featureSummary())}</span></span><span class="muted">›</span></button>
        <button class="toggle-row" id="lookBtn"><span><b>Aussehen & Anordnung</b><span class="small muted" style="display:block">Akzentfarbe, Home anpassen, Reiter anordnen</span></span><span class="muted">›</span></button>
      </div>
    </div>
    ${cloud ? `<div class="section"><p class="eyebrow">Verbindungen</p><div id="ptSettings">${partnerSettingsHtml()}</div></div>` : ''}
    <div class="section"><p class="eyebrow">Daten</p>
      <div class="row"><button class="btn btn-sm btn-ghost" id="exp">Sicherung herunterladen</button><label class="btn btn-sm btn-ghost">Sicherung laden<input type="file" id="imp" accept="application/json" hidden></label></div>
      <p class="small muted" id="bkInfo" style="margin:10px 0 0">${(() => { const d = daysSince(db.setting('lastBackup')); return d === null ? 'Noch keine Sicherung erstellt' : `Letzte Sicherung: ${d === 0 ? 'heute' : d === 1 ? 'gestern' : `vor ${d} Tagen`}`; })()}</p>
      <button class="toggle-row" id="bkRemind" style="margin-top:10px" aria-pressed="${db.setting('backupRemind') !== false}"><span><b>Monatlich erinnern</b><span class="small muted" style="display:block">Hinweis auf Home, wenn die letzte Sicherung über 30 Tage alt ist</span></span><span class="switch ${db.setting('backupRemind') !== false ? 'on' : ''}"></span></button>
      <p class="small muted" style="margin-top:10px">${cloud ? 'Deine Daten liegen geschützt in deinem Konto und sind auf allen Geräten gleich.' : 'Lokaler Modus: Die Daten liegen nur auf diesem Gerät.'}</p>
    </div>`, body => {
    $('#logout', body)?.addEventListener('click', async () => {
      if (!confirm('Abmelden? Auf diesem Gerät werden die Daten entfernt, in deinem Konto bleiben sie erhalten.')) return;
      try { await db.signOut(); needsLogin = true; closeSheet(); route(); }
      catch (e) { $('#lerr', body).textContent = e.message; }
    });
    $('#featBtn', body).onclick = featuresSheet;
    $('#lookBtn', body).onclick = lookSheet;
    if (cloud) { bindData(body); bindPartnerSettings(body); refreshPartner(true).then(() => { const el = $('#ptSettings', body); if (el && !$('#sheet').hidden) { el.innerHTML = partnerSettingsHtml(); bindPartnerSettings(body); } }); } else bindProfiles(body);
  });
}

// Akzentfarbe (pro Profil) – alle Farben sind auf dem dunklen Hintergrund gut lesbar
const ACCENTS = [
  { k: 'sand', label: 'Sand', c: '#C9AE86' }, { k: 'rose', label: 'Rosé', c: '#D69A94' }, { k: 'koralle', label: 'Koralle', c: '#E58C6A' },
  { k: 'gold', label: 'Gold', c: '#E3B94F' }, { k: 'lime', label: 'Limette', c: '#B8D46A' }, { k: 'salbei', label: 'Salbei', c: '#98B092' },
  { k: 'mint', label: 'Mint', c: '#7FCDB1' }, { k: 'himmel', label: 'Himmel', c: '#8DB7D9' }, { k: 'lavendel', label: 'Lavendel', c: '#AFA0D8' }, { k: 'pink', label: 'Pink', c: '#E38DB8' },
];
const accentOf = () => ACCENTS.find(a => a.k === db.setting('accent')) || ACCENTS[0];
function applyAccent() {
  const c = accentOf().c, rgb = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(',');
  const st = document.documentElement.style;
  st.setProperty('--lime', c); st.setProperty('--lime-rgb', rgb);
}

function bindProfiles(body) {
    $$('.profile-pick button', body).forEach(b => b.onclick = () => { db.setActive(b.dataset.id); closeSheet(); go('home'); });
    $('#np', body).oninput = () => $('#nperr', body).textContent = '';
    $('#npadd', body).onclick = () => {
      const n = $('#np', body).value.trim();
      if (!n) { $('#nperr', body).textContent = 'Gib einen Namen ein.'; return; }
      db.addProfile(n, PROFILE_COLORS[db.profiles().length % PROFILE_COLORS.length]);
      closeSheet(); go('home');
    };
    bindData(body);
}

function bindData(body) {
  $('#exp', body).onclick = async () => { if (await downloadBackup()) { const i = $('#bkInfo', body); if (i) i.textContent = 'Letzte Sicherung: heute'; } };
  $('#bkRemind', body)?.addEventListener('click', e => {
    const on = db.setting('backupRemind') === false; db.setSetting('backupRemind', on);
    e.currentTarget.setAttribute('aria-pressed', on); $('.switch', e.currentTarget).classList.toggle('on', on);
  });
  $('#imp', body).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!confirm('Die Sicherung ersetzt deine aktuellen Daten. Fortfahren?')) return;
    try { db.importJson(await f.text()); closeSheet(); toast('Sicherung geladen'); route(); }
    catch { toast('Datei konnte nicht gelesen werden'); }
  };
}

function topBar(title, sub) {
  const p = db.activeProfile();
  return `<div class="top">
    <div><p class="eyebrow">${esc(sub)}</p><h1 class="h-display h-lg">${title}</h1></div>
    <button class="avatar" id="avatar" style="background:var(--lime)" aria-label="${db.cloudEnabled ? 'Konto' : 'Profil wechseln'}" data-sync="${db.cloudEnabled ? db.syncStatus() : ''}">${esc(p.name[0]?.toUpperCase())}</button>
  </div>`;
}
function bindTop() { $('#avatar')?.addEventListener('click', profileSheet); bindPlanSeg(); }
const progTop = sub => topBar('Fortschritt', sub) + planSeg('fortschritt');

// ---------- Home ----------
function renderHome() {
  const p = db.activeProfile();
  const plan = db.plan();
  const sessions = db.sessions().filter(s => s.finished);
  const active = db.activeSession();
  const ti = todayIdx();
  const tplKey = plan?.week?.[ti];
  const tpl = tplKey ? plan.templates[tplKey] : null;
  const wk = startOfWeek();
  const weekSessions = sessions.filter(s => new Date(s.date) >= wk);
  const plannedCount = plan ? Object.keys(plan.week).length : 0;
  const volume = weekSessions.reduce((a, s) => a + s.entries.reduce((b, e) => b + e.sets.filter(isWork).reduce((c, x) => c + (x.w || 0) * (x.r || 0), 0), 0), 0);
  const hour = new Date().getHours();
  const greet = hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Hallo' : 'Guten Abend';

  let hero;
  if (active) {
    const t = active.templateId && plan?.templates[active.templateId];
    hero = heroHtml(active.entries.map(e => e.exId), 'Läuft gerade', t?.name || active.tplName || 'Freies Training', `<button class="btn btn-lime btn-block" id="resume">${ICON.play} Training fortsetzen</button>`);
  } else if (!plan) {
    // Ohne Plan kein Hinweis – Freies Training und Übungen stehen direkt darunter
    hero = '';
  } else if (tpl) {
    const doneToday = sessions.some(s => sameDay(s.date, new Date()));
    hero = heroHtml(tpl.items.map(i => i.exId), doneToday ? 'Heute erledigt ✓' : `${WEEKDAYS[ti]} · ${GOALS[plan.goal].label}`, tpl.name,
      `<button class="btn btn-lime btn-block" id="start" data-tpl="${tplKey}">${ICON.play} ${doneToday ? 'Nochmal trainieren' : 'Training starten'}</button>`);
  } else {
    hero = `<div class="hero hero-rest"><span class="tag tag-dark">${WEEKDAYS[ti]} · Ruhetag</span><h2 class="h-display h-xl" style="margin:14px 0 8px">Erholung<br>ist Training.</h2><p class="muted" style="margin:0">Muskeln wachsen in der Pause. Lust auf Bewegung? Dann locker Cardio, freies Training oder eine Einheit vorziehen.</p></div>`;
  }

  const quick = active ? '' : `<div class="quick">
      <button class="quick-card lime-card" id="freeStart"><span class="qi">${ICON.grid}</span><span class="qt">Freies Training</span><span class="qs">Übungen spontan wählen</span></button>
      ${plan ? `<button class="quick-card" id="otherTpl"><span class="qi">${ICON.list}</span><span class="qt">Andere Einheit</span><span class="qs">aus deinem Plan</span></button>`
             : `<a class="quick-card" href="#/uebungen"><span class="qi">${ICON.grid}</span><span class="qt">Übungen</span><span class="qs">Katalog ansehen</span></a>`}
    </div>
    <button class="out-link" id="outStart"><span class="out-pics">${OUTDOOR.slice(0, 3).map(a => img(a)).join('')}</span><span><b>Ausdauer eintragen</b><span class="small muted" style="display:block">Laufen, Rad, Schwimmen, Wandern · auch Garmin-Datei</span></span><span class="muted">›</span></button>`;

  const blocks = {
    hero: () => hero,
    quick: () => quick,
    cycle: () => db.setting('diary') ? cycleHomeCard() : '',
    meals: () => mealsEnabled() ? mealHomeCard() : '',
    foodplan: () => recipesEnabled() ? foodPlanHomeCard() : '',
    trainplan: () => trainPlanHomeCard(),
    myplans: () => active || !myPlans().length ? '' : `<div class="section"><div class="section-head"><h2 class="h-display h-md">Meine Pläne</h2><a class="small muted" href="#/plan?eigene">Bearbeiten ›</a></div>
      <div class="myplan-row">${myPlans().map(mp => `<button class="myplan-card" data-mp="${mp.id}"><span class="thumbs">${mpPics(mp).map(e => img(e)).join('')}</span><b>${esc(mp.name)}</b><span class="small muted">${esc(mpSummary(mp))}</span><span class="mp-go">${ICON.play} Starten</span></button>`).join('')}</div></div>`,
    partner: () => `<div id="partnerSlot">${partnerCardsHtml()}</div>`,
    recovery: () => `<div class="section"><div class="section-head"><h2 class="h-display h-md">Erholung</h2><button class="icon-btn info-btn" id="recInfo" aria-label="So wird die Erholung berechnet">${ICON.info}</button></div>${recoveryCard(!sessions.length)}</div>`,
    week: () => `<div class="section">
      <div class="section-head"><h2 class="h-display h-md">Diese Woche</h2><a class="small muted" href="#/plan?woche">Coach ›</a></div>
      <div class="week">${WEEKDAYS.map((d, i) => {
        const date = new Date(wk); date.setDate(wk.getDate() + i);
        const done = sessions.some(s => sameDay(s.date, date));
        return `<div class="day ${plan?.week?.[i] ? 'planned' : ''} ${done ? 'done' : ''} ${i === ti ? 'today' : ''}" data-wk="${keyOf(date)}" role="button" tabindex="0" aria-label="${WEEKDAYS_LONG?.[i] || d} ansehen"><div class="d">${d}</div><div class="n">${date.getDate()}</div><div class="pip"></div></div>`;
      }).join('')}</div>
    </div>`,
    stats: () => `<div class="section stats">
      <div class="stat"><div class="v">${weekSessions.length}<span class="muted" style="font-size:18px">/${plannedCount || '–'}</span></div><div class="l">Einheiten</div></div>
      <div class="stat"><div class="v">${(volume / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })}<span class="muted" style="font-size:18px"> t</span></div><div class="l">Bewegt diese Woche</div></div>
      <div class="stat"><div class="v">${sessions.length}</div><div class="l">Trainings gesamt</div></div>
    </div>`,
    recent: () => sessions.length ? `<div class="section"><div class="section-head"><h2 class="h-display h-md">Zuletzt</h2><a class="small muted" href="#/fortschritt" id="allTrainings">Alle Trainings ›</a></div><div class="stack">
      ${sessions.slice(-3).reverse().map(s => `<button class="card row between" data-sid="${s.id}" style="text-align:left"><div><div style="font-weight:600">${esc(sessionName(s))}</div><div class="small muted">${fmtDate(s.date)} · ${s.entries.length} Übungen</div></div><div class="thumbs">${s.entries.slice(0, 4).map(e => img(ex(e.exId))).join('')}</div></button>`).join('')}
    </div></div>` : '',
  };
  const hidden = homeHidden();
  view.innerHTML = `
    ${topBar(`${greet},<br><span class="lime">${esc(p.name)}</span>`, fmtDateLong(new Date()))}
    ${backupCard()}
    ${homeOrder().filter(k => !hidden.includes(k) || (k === 'hero' && active)).map(k => blocks[k]()).join('\n')}
    <button class="home-edit small muted" id="homeEdit">${ICON.edit} Home anpassen</button>`;
  $('#homeEdit').onclick = homeOrderSheet;
  $$('[data-wk]').forEach(b => b.onclick = () => weekDaySheet(b.dataset.wk));
  $$('[data-sid]').forEach(b => b.onclick = () => sessionSheet(b.dataset.sid));
  bindRecovery(view);
  $('#recInfo', view)?.addEventListener('click', recoveryInfoSheet);
  bindBackupCard();
  bindPartnerCard(view); refreshPartner();
  $('#outStart')?.addEventListener('click', () => outdoorSheet());
  bindFoodPlanHome(view);
  bindTrainPlan(view, renderHome);
  $$('[data-meal-go]').forEach(b => b.onclick = ev => { ev.preventDefault(); mealDay = null; mealTab = 'tag'; mealFocus = b.dataset.mealGo || null; go('essen'); });
  $$('[data-qf]').forEach(b => b.onclick = () => {
    const k = todayKey(); db.setDiaryDay(k, { ...db.diaryDay(k), period: b.dataset.qf || undefined });
    toast(b.dataset.qf ? `Periode heute: ${FLOW[b.dataset.qf]}` : 'Gespeichert'); renderHome();
  });
  $$('[data-day]').forEach(b => b.onclick = () => diaryDaySheet(b.dataset.day));
  $('#allTrainings')?.addEventListener('click', () => { progTab = 'trainings'; });
  bindTop();
  $('#resume')?.addEventListener('click', () => go('training'));
  $('#start')?.addEventListener('click', e => startSession(e.currentTarget.dataset.tpl));
  $('#freeStart')?.addEventListener('click', startFree);
  $('#otherTpl')?.addEventListener('click', pickTemplateSheet);
  $$('[data-mp]').forEach(b => b.onclick = () => startMyPlan(b.dataset.mp));
  if ($('#homeSupp')) bindSupp($('#homeSupp'));
  if ($('#homeSymp')) bindSymptoms($('#homeSymp'), renderHome);
}

// ---------- Eigene Pläne ----------
// Frei zusammengestellte Pläne: spontan starten, an einzelnen Tagen oder wiederkehrend an Wochentagen (days) einplanen.
const myPlans = () => db.setting('myPlans') || [];
const saveMyPlans = list => db.setSetting('myPlans', list);
// Ein Plan kann Kraftübungen (items) und Ausdauer-Blöcke (cardio: Lauf, Rad … mit Ziel) enthalten
const mpGym = mp => (mp?.items || []).filter(id => ex(id));
const mpCardio = mp => mp?.cardio || [];
const mpSummary = mp => { const g = mpGym(mp).length; return [g ? `${g} ${g === 1 ? 'Übung' : 'Übungen'}` : '', ...mpCardio(mp).map(runShort)].filter(Boolean).join(' · ') || 'leer'; };
const mpPics = mp => [...mpCardio(mp).map(r => ex(r.act)), ...mpGym(mp).map(ex).filter(e => e.type !== 'cardio')].filter(Boolean).slice(0, 3);
function startMyPlan(id) {
  if (db.activeSession()) { go('training'); return; }
  const mp = myPlans().find(x => x.id === id); if (!mp) return;
  // Reiner Ausdauer-Plan: direkt eintragen bzw. Datei importieren
  if (!mpGym(mp).length && mpCardio(mp).length) { closeSheet(); outdoorSheet(null, { act: mpCardio(mp)[0].act, spec: mpCardio(mp)[0] }); return; }
  db.saveSession({ id: db.uid(), date: new Date().toISOString(), templateId: null, myPlanId: id, entries: mpGym(mp).map(newEntry), finished: false });
  go('training');
  if (mpCardio(mp).length) toast(`${mpCardio(mp).map(runShort).join(', ')}: nach dem Lauf eintragen oder importieren`);
}
// Reiter „Training“: Fortschritt · Übungen · Meine Pläne · Coach (Wochenplan). Der zuletzt genutzte Bereich öffnet sich wieder.
let planTab = null;
const setPlanTab = t => { planTab = t; if (prefs.trainTab !== t) { prefs.trainTab = t; savePrefs(); } };
const planSeg = tab => `<div class="seg plan-seg" style="margin-bottom:16px">
  <button class="${tab === 'fortschritt' ? 'on' : ''}" data-pt="fortschritt">Fortschritt</button>
  <button class="${tab === 'uebungen' ? 'on' : ''}" data-pt="uebungen">Übungen</button>
  <button class="${tab === 'eigene' ? 'on' : ''}" data-pt="eigene">Meine Pläne</button>
  <button class="${tab === 'woche' ? 'on' : ''}" data-pt="woche">Coach</button></div>`;
const bindPlanSeg = () => $$('[data-pt]').forEach(b => b.onclick = () => {
  const t = b.dataset.pt; setPlanTab(t); renderPlan.wizard = false;
  if (t === 'uebungen' || t === 'fortschritt') go(t); else if (route.last === 'plan') renderPlan(); else go('plan');
});

function renderMyPlans() {
  const list = myPlans();
  view.innerHTML = `
    ${topBar('Meine Pläne', 'Spontan starten oder fest einplanen')}
    ${planSeg('eigene')}
    ${runProgramCard()}
    <div class="section-head" style="margin-top:6px"><h2 class="h-display h-md">Eigene Pläne</h2></div>
    ${list.length ? '' : '<div class="info-box" style="margin-bottom:14px">Stell dir Pläne aus allen Übungen zusammen, z. B. „Oberkörper kurz“, „Beine & Po“ oder „Easy-Lauf + Gym“. Auch Läufe und Radtouren mit Ziel (km, Zone, Pace) gehören dazu. Sie stehen auf Home bereit und lassen sich wiederkehrend einplanen.</div>'}
    <div class="stack">${list.map(mp => `<div class="card myplan-item">
      <div class="row between" style="gap:10px"><div style="min-width:0"><div class="h-display h-md">${esc(mp.name)}</div>${(mp.days || []).length ? `<div class="small lime">Jede Woche: ${esc(daysText(mp.days))}</div>` : ''}<div class="small muted ellipsis">${[...mpCardio(mp).map(runShort), ...mpGym(mp).map(id => ex(id)?.name || '')].filter(Boolean).map(esc).join(' · ')}</div></div><button class="icon-btn" data-mpedit="${mp.id}" aria-label="${esc(mp.name)} bearbeiten">${ICON.edit}</button></div>
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn btn-lime" data-mp="${mp.id}" style="flex:1">${ICON.play} Starten</button><button class="btn btn-ghost" data-mpplan="${mp.id}" style="flex:1">${ICON.plus} Einplanen</button></div></div>`).join('')}</div>
    <button class="btn btn-ghost btn-block section" id="mpnew">${ICON.plus} Neuer Plan</button>`;
  bindTop(); bindPlanSeg();
  $$('[data-mp]').forEach(b => b.onclick = () => startMyPlan(b.dataset.mp));
  $$('[data-mpedit]').forEach(b => b.onclick = () => myPlanEditor(list.find(x => x.id === b.dataset.mpedit)));
  $$('[data-mpplan]').forEach(b => b.onclick = () => planMyPlanSheet(b.dataset.mpplan));
  $('#mpnew').onclick = () => myPlanEditor(null);
  bindRunProgramCard(view);
}

function myPlanEditor(orig, draft = null) {
  const d = draft || (orig ? { ...orig, items: [...orig.items], cardio: [...mpCardio(orig)] } : { id: db.uid(), name: '', items: [], cardio: [] });
  const draw = body => {
    body.innerHTML = `<div class="sheet-grip"></div>
      <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg" style="margin:0">${orig ? 'Plan bearbeiten' : 'Neuer Plan'}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
      <div class="field"><label for="mpname">Name</label><input id="mpname" class="input" maxlength="40" placeholder="z. B. Oberkörper kurz, Easy + Gym" value="${esc(d.name)}" autocomplete="off"></div>
      <p class="eyebrow">Ausdauer</p>
      ${d.cardio.map((r, i) => `<div class="tpl-item">${img(ex(r.act))}<div style="min-width:0"><b>${esc(runShort(r))}</b><div class="small muted ellipsis">${esc(runDetail(r))}</div></div>
        <div class="row" style="gap:4px"><button class="icon-btn" data-cedit="${i}" aria-label="ändern">${ICON.edit}</button><button class="icon-btn" data-cdel="${i}" aria-label="entfernen" style="color:var(--hot)">${ICON.trash}</button></div></div>`).join('')}
      <button class="btn btn-ghost btn-block" id="mpcardio" style="margin-top:4px">${ICON.plus} Lauf, Rad, Schwimmen … hinzufügen</button>
      <p class="eyebrow section">Übungen</p>
      ${d.items.length ? d.items.map((id, i) => { const e = ex(id); return e ? `<div class="tpl-item">${img(e)}<div style="font-weight:600">${esc(e.name)}</div>
        <div class="row" style="gap:4px"><button class="icon-btn" data-up="${i}" aria-label="nach oben">${ICON.up}</button><button class="icon-btn" data-down="${i}" aria-label="nach unten">${ICON.down}</button><button class="icon-btn" data-del="${i}" aria-label="entfernen" style="color:var(--hot)">${ICON.trash}</button></div></div>` : ''; }).join('') : '<p class="small muted">Noch keine Übungen.</p>'}
      <button class="btn btn-ghost btn-block" id="mpadd" style="margin-top:8px">${ICON.plus} Übungen hinzufügen</button>
      <div class="err" id="mperr"></div>
      <button class="btn btn-lime btn-block section" id="mpsave">Speichern</button>
      ${orig ? '<button class="btn btn-block btn-danger" id="mpdel" style="background:transparent;margin-top:6px">Plan löschen</button>' : ''}`;
    const keepName = () => { d.name = $('#mpname', body).value; };
    $$('[data-up]', body).forEach(b => b.onclick = () => { keepName(); const i = +b.dataset.up; if (i > 0) { [d.items[i - 1], d.items[i]] = [d.items[i], d.items[i - 1]]; draw(body); } });
    $$('[data-down]', body).forEach(b => b.onclick = () => { keepName(); const i = +b.dataset.down; if (i < d.items.length - 1) { [d.items[i + 1], d.items[i]] = [d.items[i], d.items[i + 1]]; draw(body); } });
    $$('[data-del]', body).forEach(b => b.onclick = () => { keepName(); d.items.splice(+b.dataset.del, 1); draw(body); });
    $('#mpadd', body).onclick = () => { keepName(); exercisePicker(ids => { d.items.push(...ids); myPlanEditor(orig, d); }, d.items); };
    const back = () => myPlanEditor(orig, d);
    $('#mpcardio', body).onclick = () => { keepName(); runSpecSheet(null, r => { d.cardio.push(r); back(); }, back); };
    $$('[data-cedit]', body).forEach(b => b.onclick = () => { keepName(); const i = +b.dataset.cedit; runSpecSheet(d.cardio[i], r => { d.cardio[i] = r; back(); }, back); });
    $$('[data-cdel]', body).forEach(b => b.onclick = () => { keepName(); d.cardio.splice(+b.dataset.cdel, 1); draw(body); });
    $('#mpsave', body).onclick = () => {
      keepName(); d.name = d.name.trim();
      if (!d.name) { $('#mperr', body).textContent = 'Gib dem Plan einen Namen.'; return; }
      if (!d.items.length && !d.cardio.length) { $('#mperr', body).textContent = 'Füge mindestens eine Übung oder einen Lauf hinzu.'; return; }
      const list = myPlans().filter(x => x.id !== d.id);
      const i = myPlans().findIndex(x => x.id === d.id);
      const { cardio: _c, ...rest } = orig || {};
      list.splice(i < 0 ? list.length : i, 0, { ...rest, id: d.id, name: d.name, items: d.items, ...(d.cardio.length ? { cardio: d.cardio } : {}) });
      saveMyPlans(list); closeSheet(); toast('Plan gespeichert'); setPlanTab('eigene');
      if (route.last === 'plan') renderPlan(); else if (route.last === 'home') renderHome();
    };
    $('#mpdel', body)?.addEventListener('click', () => {
      if (!confirm(`„${orig.name}“ löschen? Bisherige Trainings bleiben erhalten.`)) return;
      saveMyPlans(myPlans().filter(x => x.id !== orig.id)); closeSheet(); toast('Plan gelöscht'); renderPlan();
    });
  };
  openSheet('', body => draw(body));
}

// ---------- Trainingsplan (Home-Karte, wie der Essensplan) ----------
// Zwei Quellen: die Coach-Woche (wiederkehrend je Wochentag) und eingeplante Einträge mit Datum
// (eigener Plan, Coach-Einheit, draußen oder freier Text) in der Einstellung „trainPlan“.
const myTrainPlan = () => db.setting('trainPlan') || [];
const saveTrainPlan = l => { const cut = addDays(todayKey(), -56); db.setSetting('trainPlan', l.filter(x => x.date >= cut)); };
let trainWeek = 0;
const dayIdxOf = k => (parseKey(k).getDay() + 6) % 7;
function trainItemsOf(k) {
  const plan = db.plan(), out = [];
  const tk = plan?.week?.[dayIdxOf(k)];
  const tp = myTrainPlan(), idx = dayIdxOf(k);
  const skipped = ref => tp.some(x => x.date === k && x.skip === ref);
  if (tk && plan.templates[tk] && !skipped(tk)) out.push({ id: `coach-${k}`, date: k, kind: 'tpl', ref: tk, coach: true });
  // Eigene Pläne mit festen Wochentagen (wiederkehrend, wie beim Coach)
  for (const mp of myPlans()) if ((mp.days || []).includes(idx) && !skipped(mp.id) && !tp.some(x => x.date === k && x.kind === 'my' && x.ref === mp.id && !x.skip))
    out.push({ id: `my-${mp.id}-${k}`, date: k, kind: 'my', ref: mp.id, recurring: true });
  // Wiederkehrende Termine (z. B. Fußballspiel), außer in einer eingetragenen Pause
  for (const ev of trainEvents()) if ((ev.days || []).includes(idx) && !skipped(ev.id) && !(ev.pause?.from && k >= ev.pause.from && k <= (ev.pause.to || ev.pause.from)))
    out.push({ id: `ev-${ev.id}-${k}`, date: k, kind: 'event', ref: ev.id, text: ev.text, hard: ev.hard, recurring: true });
  for (const x of tp) if (x.date === k && !x.skip) out.push(x);
  return out;
}
// Termine: Spiele, Kurse, Wettkämpfe anderer Sportarten – wiederkehrend (days) mit optionaler Pause
const trainEvents = () => db.setting('trainEvents') || [];
const saveTrainEvents = l => db.setSetting('trainEvents', l);
const DAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const daysText = days => (days || []).length === 7 ? 'täglich' : [...(days || [])].sort().map(d => DAY_SHORT[d]).join(', ');
function trainItemInfo(x) {
  const plan = db.plan();
  if (x.kind === 'tpl') { const t = plan?.templates[x.ref]; return { title: t?.name || 'Coach-Einheit', sub: x.coach ? 'Coach' : 'Coach-Einheit', ids: t?.items.map(i => i.exId) || [], ok: !!t }; }
  if (x.kind === 'my') { const mp = myPlans().find(p => p.id === x.ref); return { title: mp?.name || 'Gelöschter Plan', sub: mp ? `Mein Plan · ${mpSummary(mp)}` : 'Mein Plan', ids: mp ? [...mpCardio(mp).map(r => r.act), ...mpGym(mp)] : [], ok: !!mp }; }
  if (x.kind === 'out') { const a = OUTDOOR.find(o => o.id === x.ref); return { title: a?.name || 'Draußen', sub: 'Ausdauer', ids: a ? [a.id] : [], ok: true }; }
  if (x.kind === 'run') return { title: runShort(x.run), sub: runSub(x.run), ids: [x.run.act], ok: true };
  if (x.kind === 'event') return { title: x.text || 'Termin', sub: x.recurring ? `Termin · jeden ${WEEKDAYS_LONG[dayIdxOf(x.date)]}` : 'Termin', ids: [], ok: false, event: true };
  return { title: x.text || 'Training', sub: 'Frei', ids: [], ok: true };
}
// Erledigt, wenn an dem Tag ein passendes Training abgeschlossen wurde
const outdoorOn = (k, act) => db.sessions().filter(s => s.finished && s.outdoor && keyOf(new Date(s.date)) === k && (!act || s.entries[0]?.exId === act));
function trainDone(x) {
  const day = db.sessions().filter(s => s.finished && keyOf(new Date(s.date)) === x.date);
  if (x.kind === 'tpl') return day.some(s => s.templateId === x.ref);
  if (x.kind === 'my') {
    const mp = myPlans().find(p => p.id === x.ref); if (!mp) return day.some(s => s.myPlanId === x.ref);
    return (!mpGym(mp).length || day.some(s => s.myPlanId === x.ref)) && mpCardio(mp).every(r => outdoorOn(x.date, r.act).length);
  }
  if (x.kind === 'out') return day.some(s => s.outdoor && s.entries[0]?.exId === x.ref);
  if (x.kind === 'run') return outdoorOn(x.date, x.run.act).length > 0;
  if (x.kind === 'event') return false;
  return day.length > 0;
}
function trainRow(x, cls) {
  const i = trainItemInfo(x), done = trainDone(x);
  const pic = i.ids.map(ex).find(e => e && (e.outdoor || e.type !== 'cardio'));
  // Heute: direkt starten, ohne erst den Eintrag zu öffnen
  const canStart = x.date === todayKey() && i.ok && !done && !db.activeSession();
  const cardio = x.kind === 'out' || x.kind === 'run' || (x.kind === 'my' && !mpGym(myPlans().find(p => p.id === x.ref)).length);
  return `<div class="tp-line"><button class="${cls} ${done ? 'done' : ''} ${i.event ? 'tp-event' : ''}" data-tp="${esc(x.id)}" data-tpd="${x.date}">
    <span class="tp-pic">${pic ? img(pic) : i.event ? ICON.cal : ICON.grid}</span><span class="ellipsis"><b>${esc(i.title)}</b><span class="small muted"> · ${esc(i.sub)}</span></span>
    ${done ? `<span class="tp-done">${ICON.check}</span>` : ''}</button>
    ${canStart ? `<button class="btn btn-lime tp-start" data-tps="${esc(x.id)}" data-tpd="${x.date}" aria-label="${cardio ? 'Eintragen' : 'Training starten'}: ${esc(i.title)}">${ICON.play}</button>` : ''}</div>`;
}
function startTrainItem(x) {
  closeSheet();
  if (x.kind === 'tpl') startSession(x.ref); else if (x.kind === 'my') startMyPlan(x.ref);
  else if (x.kind === 'out') outdoorSheet(null, { act: x.ref });
  else if (x.kind === 'run') outdoorSheet(null, { act: x.run.act, spec: x.run });
  else if (x.kind !== 'event') startFree();
}
function trainPlanHomeCard() {
  const t = todayKey(), tm = addDays(t, 1);
  const weekEnd = addDays(weekStartOf(t), 6);
  let later = 0; for (let k = addDays(t, 2); k <= weekEnd; k = addDays(k, 1)) later += trainItemsOf(k).length;
  const dayBlock = (k, label) => {
    const items = trainItemsOf(k);
    return `<div class="fp-day"><div class="fp-dlabel"><b>${label}</b><span class="small muted">${parseKey(k).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })}</span></div>
      <div class="fp-items">${items.length ? items.map(x => trainRow(x, 'fp-item tp-item')).join('') : `<button class="fp-empty" data-tp-add="${k}">${ICON.plus} ${k === t ? 'Ruhetag' : 'nichts geplant'}</button>`}</div></div>`;
  };
  return `<div class="section"><div class="section-head"><h2 class="h-display h-md">Trainingsplan</h2><button class="small muted link-btn" id="tpWeek">Woche ›</button></div>
    <div class="card fp-card">${dayBlock(t, 'Heute')}${dayBlock(tm, 'Morgen')}
      <div class="fp-foot"><span class="small muted">${later ? `Diese Woche noch ${later} ${later === 1 ? 'Einheit' : 'Einheiten'}` : 'Sonst ist diese Woche nichts geplant'}</span>
        <button class="small lime link-btn" data-tp-add="${trainItemsOf(t).length && !trainItemsOf(tm).length ? tm : t}">${ICON.plus} Einplanen</button></div>
    </div></div>`;
}
function bindTrainPlan(root, redraw) {
  $('#tpWeek', root)?.addEventListener('click', () => trainWeekSheet());
  $$('[data-tp-add]', root).forEach(b => b.onclick = () => trainEntrySheet({ date: b.dataset.tpAdd }, redraw));
  $$('[data-tp]', root).forEach(b => b.onclick = () => {
    const x = trainItemsOf(b.dataset.tpd).find(i => i.id === b.dataset.tp); if (x) trainItemSheet(x, redraw);
  });
  $$('[data-tps]', root).forEach(b => b.onclick = () => {
    const x = trainItemsOf(b.dataset.tpd).find(i => i.id === b.dataset.tps); if (x) startTrainItem(x);
  });
}
// Ein Eintrag: starten (heute), eintragen/importieren, verschieben, entfernen
function trainItemSheet(x, redraw) {
  const i = trainItemInfo(x), isToday = x.date === todayKey(), done = trainDone(x);
  const when = parseKey(x.date).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const mp = x.kind === 'my' ? myPlans().find(p => p.id === x.ref) : null;
  const ev = x.kind === 'event' && x.recurring ? trainEvents().find(e => e.id === x.ref) : null;
  const canAct = isToday || x.date < todayKey();
  const runs = x.kind === 'run' ? [x.run] : mp ? mpCardio(mp) : [];
  const gymIds = x.kind === 'my' ? mpGym(mp) : x.kind === 'tpl' ? i.ids : [];
  const actual = r => outdoorOn(x.date, r.act)[0];
  const gymStart = (x.kind === 'tpl' || x.kind === 'text' || (x.kind === 'my' && gymIds.length)) && i.ok && canAct;
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:6px"><p class="eyebrow" style="margin:0">${esc(x.ph || i.sub)} · ${when}</p><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <h2 class="h-display h-lg" style="margin:0 0 10px">${esc(x.kind === 'run' ? (RUN_TYPES[x.run.type]?.label || i.title) : i.title)}</h2>
    ${runs.map((r, n) => { const a = actual(r); return `<div class="card run-card">${runSpecHtml(r)}
      ${a ? runCompareHtml(r, a) : canAct ? `<div class="row" style="gap:8px;margin-top:12px"><button class="btn btn-lime" data-rlog="${n}" style="flex:1">${ICON.check} Eintragen</button><button class="btn btn-ghost" data-rimp="${n}" style="flex:1">${ICON.upload} Garmin-Datei</button></div>` : ''}
      ${a ? `<button class="btn btn-ghost btn-block" data-ropen="${a.id}" style="margin-top:10px">Einheit ansehen</button>` : ''}</div>`; }).join('')}
    ${gymIds.length ? `${runs.length ? '<p class="eyebrow" style="margin-top:14px">Krafttraining</p>' : ''}<ul class="mini-list" style="margin:0 0 14px">${gymIds.map(id => `<li>${esc(ex(id)?.name || id)}</li>`).join('')}</ul>` : ''}
    ${done && !runs.length ? '<div class="info-box" style="margin-bottom:12px">Erledigt ✓</div>' : ''}
    ${x.kind === 'out' && canAct && !done ? `<button class="btn btn-lime btn-block" id="tiStart">${ICON.check} Eintragen</button>` : ''}
    ${gymStart ? `<button class="btn btn-lime btn-block" id="tiStart">${ICON.play} ${done ? 'Nochmal trainieren' : runs.length ? 'Krafttraining starten' : 'Training starten'}</button>` : ''}
    ${x.kind === 'event' ? `<p class="small muted" style="margin:0 0 6px">${x.hard ? 'Zählt als harte Belastung – der Laufplan hält den Tag davor bewusst locker.' : 'Steht als Termin in deinem Trainingsplan.'}</p>` : ''}
    ${x.kind === 'run' ? `<button class="btn btn-ghost btn-block" id="tiEdit" style="margin-top:8px">${ICON.edit} Einheit ändern</button>` : ''}
    ${x.coach ? `<p class="tiny-hint" style="margin-top:12px">Kommt aus deiner Coach-Woche (jeden ${WEEKDAYS_LONG[dayIdxOf(x.date)]}). Du kannst sie für diesen Tag auslassen; die Woche selbst änderst du im Coach.</p>
      <button class="btn btn-ghost btn-block" id="tiSkip" style="margin-top:8px">Nur an diesem Tag auslassen</button>`
      : ev ? `<p class="tiny-hint" style="margin-top:12px">Jede Woche: ${esc(daysText(ev.days))}${ev.pause?.from ? ` · Pause ${fmtKey(ev.pause.from)} – ${fmtKey(ev.pause.to || ev.pause.from)}` : ''}.</p>
      <button class="btn btn-ghost btn-block" id="tiSkip" style="margin-top:8px">Nur an diesem Tag auslassen</button>
      <button class="btn btn-ghost btn-block" id="tiEv" style="margin-top:8px">Termin ändern</button>`
      : x.recurring ? `<p class="tiny-hint" style="margin-top:12px">Wiederkehrend: ${esc(daysText(mp?.days))}. Du kannst den Plan für diesen Tag auslassen oder die Wochentage ändern.</p>
      <button class="btn btn-ghost btn-block" id="tiSkip" style="margin-top:8px">Nur an diesem Tag auslassen</button>
      <button class="btn btn-ghost btn-block" id="tiPlan" style="margin-top:8px">Wochentage ändern</button>`
      : `<div class="field" style="margin-top:14px"><label for="tiDate">Verschieben auf</label><input id="tiDate" class="input" type="date" value="${x.date}"></div>
      <button class="btn btn-block btn-danger" id="tiDel" style="background:transparent;margin-top:4px">Aus dem Plan entfernen</button>`}`, body => {
    const after = msg => { closeSheet(); if (msg) toast(msg); redraw?.(); };
    $('#tiStart', body)?.addEventListener('click', () => startTrainItem(x));
    $('#tiPlan', body)?.addEventListener('click', () => planMyPlanSheet(x.ref));
    $('#tiEv', body)?.addEventListener('click', () => eventSheet(ev, redraw));
    $('#tiSkip', body)?.addEventListener('click', () => { saveTrainPlan([...myTrainPlan(), { id: db.uid(), date: x.date, skip: x.ref }]); after('Für diesen Tag ausgelassen'); });
    $('#tiDate', body)?.addEventListener('change', e => { const d = e.target.value; if (!d) return; saveTrainPlan(myTrainPlan().map(y => y.id === x.id ? { ...y, date: d } : y)); after('Verschoben'); });
    $('#tiDel', body)?.addEventListener('click', () => { saveTrainPlan(myTrainPlan().filter(y => y.id !== x.id)); after('Aus dem Plan entfernt'); });
    $('#tiEdit', body)?.addEventListener('click', () => runSpecSheet(x.run, r => {
      saveTrainPlan(myTrainPlan().map(y => y.id === x.id ? { ...y, run: r } : y)); after('Einheit geändert');
    }, () => trainItemSheet(x, redraw)));
    $$('[data-rlog]', body).forEach(b => b.onclick = () => { const r = runs[+b.dataset.rlog]; closeSheet(); outdoorSheet(null, { act: r.act, spec: r, date: x.date }); });
    $$('[data-rimp]', body).forEach(b => b.onclick = () => pickTrackFiles({ spec: runs[+b.dataset.rimp] }));
    $$('[data-ropen]', body).forEach(b => b.onclick = () => sessionSheet(b.dataset.ropen));
  });
}
// Einplanen: eigener Plan, Coach-Einheit, Lauf-/Ausdauereinheit, Termin oder freier Eintrag
function trainEntrySheet(orig, redraw) {
  let date = orig.date || todayKey();
  const plan = db.plan();
  const opts = [
    ...myPlans().map(mp => ({ kind: 'my', ref: mp.id, title: mp.name, sub: `Mein Plan · ${mpSummary(mp)}` })),
    ...(plan ? Object.values(plan.templates).map(t => ({ kind: 'tpl', ref: t.id, title: t.name, sub: `Coach · ${t.items.length} Übungen` })) : []),
  ];
  const back = () => trainEntrySheet({ date }, redraw);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg" style="margin:0">Training einplanen</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <div class="field"><label for="teDate">Tag</label><input id="teDate" class="input" type="date" value="${date}"></div>
    <p class="eyebrow">Ausdauer & Termine</p>
    <div class="stack">
      <button class="toggle-row" id="teRun"><span class="row" style="gap:10px">${img(ex('laufen'))}<span><b>Lauf- oder Ausdauereinheit</b><span class="small muted" style="display:block">Art, Strecke, Pulszone und Pace festlegen</span></span></span><span class="lime">${ICON.plus}</span></button>
      <button class="toggle-row" id="teEvent"><span class="row" style="gap:10px"><span class="tp-pic">${ICON.cal}</span><span><b>Termin</b><span class="small muted" style="display:block">z. B. Fußballspiel, Kurs, Wettkampf – auch jede Woche</span></span></span><span class="lime">${ICON.plus}</span></button>
    </div>
    ${opts.length ? `<p class="eyebrow section">Pläne</p><div class="stack">${opts.map((o, i) => `<button class="toggle-row" data-te="${i}"><span><b>${esc(o.title)}</b><span class="small muted" style="display:block">${esc(o.sub)}</span></span><span class="lime">${ICON.plus}</span></button>`).join('')}</div>` : ''}
    ${!myPlans().length ? '<p class="tiny-hint">Eigene Pläne legst du unter Training → Meine Pläne an.</p>' : ''}
    <p class="eyebrow section">Oder eigener Eintrag</p>
    <div class="row" style="gap:8px"><input id="teText" class="input" style="flex:1" maxlength="60" placeholder="z. B. Yoga, Mobility" autocomplete="off"><button class="btn btn-lime" id="teAdd">${ICON.plus}</button></div>`, body => {
    $('#teDate', body).onchange = e => { date = e.target.value || date; };
    const add = entry => {
      const list = myTrainPlan().filter(y => !(y.date === date && y.skip && y.skip === entry.ref));
      saveTrainPlan([...list, { id: db.uid(), date, ...entry }]);
      closeSheet(); toast(`Eingeplant für ${date === todayKey() ? 'heute' : date === addDays(todayKey(), 1) ? 'morgen' : parseKey(date).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'numeric' })}`); redraw?.();
    };
    $$('[data-te]', body).forEach(b => b.onclick = () => { const o = opts[+b.dataset.te]; add({ kind: o.kind, ref: o.ref }); });
    $('#teRun', body).onclick = () => runSpecSheet(null, r => add({ kind: 'run', run: r }), back);
    $('#teEvent', body).onclick = () => eventSheet({ date }, redraw);
    $('#teAdd', body).onclick = () => { const text = $('#teText', body).value.trim(); if (!text) { $('#teText', body).focus(); return; } add({ kind: 'text', text }); };
  });
}
// Einen eigenen Plan einplanen: wiederkehrend an festen Wochentagen (wie beim Coach) und/oder an einzelnen Tagen
function planMyPlanSheet(id) {
  const mp = myPlans().find(p => p.id === id); if (!mp) return;
  const t = todayKey(), days = Array.from({ length: 14 }, (_, i) => addDays(t, i));
  const has = k => myTrainPlan().some(x => x.date === k && x.kind === 'my' && x.ref === id && !x.skip);
  const sel = new Set(days.filter(has));
  const wd = new Set(mp.days || []);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg" style="margin:0">${esc(mp.name)} einplanen</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="eyebrow">Jede Woche</p>
    <p class="small muted" style="margin:-4px 0 10px">Wie beim Coach: Der Plan steht an diesen Wochentagen automatisch im Trainingsplan.</p>
    <div class="tp-days tp-wd">${DAY_SHORT.map((d, i) => `<button class="chip ${wd.has(i) ? 'on' : ''}" data-tpwd="${i}" aria-pressed="${wd.has(i)}"><b>${d}</b></button>`).join('')}</div>
    <p class="eyebrow section">Zusätzlich an einzelnen Tagen</p>
    <div class="tp-days">${days.map(k => { const d = parseKey(k); return `<button class="chip ${sel.has(k) ? 'on' : ''}" data-tpday="${k}"><span>${DAY_SHORT[dayIdxOf(k)]}</span><b>${d.getDate()}.</b></button>`; }).join('')}</div>
    <p class="tiny-hint">Einzelne Tage sind für Ausnahmen gedacht, z. B. wenn du den Plan diese Woche einmal extra machen willst.</p>
    <button class="btn btn-lime btn-block section" id="tpSave">Speichern</button>`, body => {
    $$('[data-tpwd]', body).forEach(b => b.onclick = () => { const i = +b.dataset.tpwd; if (wd.has(i)) wd.delete(i); else wd.add(i); b.classList.toggle('on', wd.has(i)); b.setAttribute('aria-pressed', wd.has(i)); });
    $$('[data-tpday]', body).forEach(b => b.onclick = () => { const k = b.dataset.tpday; if (sel.has(k)) sel.delete(k); else sel.add(k); b.classList.toggle('on', sel.has(k)); });
    $('#tpSave', body).onclick = () => {
      saveMyPlans(myPlans().map(p => p.id === id ? { ...p, days: [...wd].sort() } : p));
      const keep = myTrainPlan().filter(x => !(x.kind === 'my' && x.ref === id && !x.skip && x.date >= t && !sel.has(x.date)));
      const add = [...sel].filter(k => !keep.some(x => x.date === k && x.kind === 'my' && x.ref === id && !x.skip)).map(k => ({ id: db.uid(), date: k, kind: 'my', ref: id }));
      saveTrainPlan([...keep, ...add]); closeSheet();
      toast(wd.size ? `Jede Woche: ${daysText([...wd])}` : sel.size ? `An ${sel.size} ${sel.size === 1 ? 'Tag' : 'Tagen'} eingeplant` : 'Nicht mehr eingeplant');
      if (route.last === 'plan') renderPlan(); else if (route.last === 'home') renderHome();
    };
  });
}// Wochenübersicht als Fenster, mit Blättern
function trainWeekSheet() {
  const t = todayKey(), ws = addDays(weekStartOf(t), trainWeek * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const dShort = k => parseKey(k).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });
  const wTitle = trainWeek === 0 ? 'Diese Woche' : trainWeek === 1 ? 'Nächste Woche' : trainWeek === -1 ? 'Letzte Woche' : `KW ${isoWeekNo(ws)}`;
  const count = days.reduce((a, k) => a + trainItemsOf(k).length, 0);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:10px"><h2 class="h-display h-lg" style="margin:0">Trainingsplan</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <div class="mp-week">
      <button class="icon-btn" id="twPrev" aria-label="Woche davor">‹</button>
      <button class="mp-wtitle" id="twNow"><b>${wTitle}</b><span class="small muted">${dShort(ws)} – ${dShort(days[6])} · ${count ? `${count} ${count === 1 ? 'Einheit' : 'Einheiten'}` : 'noch leer'}</span></button>
      <button class="icon-btn" id="twNext" aria-label="Woche danach">›</button>
    </div>
    <div class="stack">${days.map(k => {
      const items = trainItemsOf(k), wd = parseKey(k).toLocaleDateString('de-DE', { weekday: 'long' });
      return `<div class="card mp-day ${k === t ? 'today' : ''} ${k < t ? 'past' : ''}">
        <div class="mp-dhead"><span><b>${wd}</b> <span class="small muted">${dShort(k)}</span>${k === t ? ' <span class="tag">Heute</span>' : ''}</span>
          <button class="icon-btn mp-add" data-tp-add="${k}" aria-label="Training für ${wd} planen">${ICON.plus}</button></div>
        ${items.map(x => trainRow(x, 'mp-item tp-item')).join('')}</div>`;
    }).join('')}</div>
    <p class="tiny-hint">Coach-Einheiten wiederholen sich jede Woche. Mit ＋ planst du eigene Pläne, Läufe mit Ziel oder Termine wie ein Fußballspiel ein.</p>`, body => {
    $('#twPrev', body).onclick = () => { trainWeek--; trainWeekSheet(); };
    $('#twNext', body).onclick = () => { trainWeek++; trainWeekSheet(); };
    $('#twNow', body).onclick = () => { if (trainWeek) { trainWeek = 0; trainWeekSheet(); } };
    bindTrainPlan(body, () => { if (route.last === 'home') renderHome(); trainWeekSheet(); });
  });
}

// ---------- Ausdauer: Einheiten mit Ziel, Termine, Laufplan, Garmin-Import ----------
// Eine Ausdauer-Einheit („run“) beschreibt, was geplant ist: { act, type, km, min, zone, pace [s/km von, bis], hr [von, bis], desc }.
// Sie steht als Eintrag im Trainingsplan (kind: 'run') oder als Block in einem eigenen Plan (mp.cardio).
const runProfile = () => db.setting('runProfile') || {};
const runProgram = () => db.setting('runProgram') || null;
const raceOf = pg => pg?.targetSec ? { km: pg.km, pace: Math.round(pg.targetSec / pg.km) } : null;
const hasPace = act => act === 'laufen' || act === 'wandern';
const runAmount = r => r.km ? `${fmtDec(r.km, 1)} km` : r.min ? `${r.min} min` : '';
const runShort = r => {
  const t = r.act === 'laufen' && r.type && r.type !== 'other' ? RUN_TYPES[r.type]?.label : ex(r.act)?.name || 'Ausdauer';
  return [t, runAmount(r)].filter(Boolean).join(' · ');
};
const hrRange = h => !h ? '' : h[0] && h[1] ? `HF ${h[0]}–${h[1]}` : h[0] ? `HF ab ${h[0]}` : h[1] ? `HF bis ${h[1]}` : '';
const paceRange = r => r.pace && hasPace(r.act) ? `${fmtPace(r.pace[0])}–${fmtPace(r.pace[1])}` : '';
const zoneLabel = z => z === 'RT' ? 'Renntempo' : z || '';
const runSub = r => [r.act !== 'laufen' && r.type && r.type !== 'other' ? RUN_TYPES[r.type]?.label : '', zoneLabel(r.zone), paceRange(r), hrRange(r.hr)].filter(Boolean).join(' · ') || 'Ausdauer';
const runDetail = r => [runSub(r), r.desc].filter(Boolean).join(' · ');

function runSpecHtml(r) {
  const z = r.zone && r.zone !== 'RT' ? runZones(runProfile()).find(x => x.k === r.zone) : null;
  const kv = [
    r.km ? [fmtDec(r.km, 1), 'km'] : null, r.min ? [r.min, 'min'] : null,
    paceRange(r) ? [paceRange(r), 'min/km'] : null, r.hr ? [hrRange(r.hr).replace('HF ', ''), 'bpm'] : null,
  ].filter(Boolean);
  return `<div class="run-spec"><div class="row" style="gap:10px">${img(ex(r.act))}<div style="min-width:0"><b>${esc(runShort(r))}</b>
      <div class="small muted">${r.zone ? `<span class="zone-tag z-${esc(r.zone)}">${esc(r.zone === 'RT' ? 'RT' : r.zone)}</span> ${esc(r.zone === 'RT' ? 'Renntempo' : z?.name || '')}` : esc(ex(r.act)?.name || '')}</div></div></div>
    ${kv.length ? `<div class="run-kv">${kv.map(([v, l]) => `<div><b>${esc(v)}</b><span>${l}</span></div>`).join('')}</div>` : ''}
    ${r.desc ? `<p class="small" style="margin:10px 0 0">${esc(r.desc)}</p>` : ''}</div>`;
}
// Geplant vs. gemacht
function runCompareHtml(r, s) {
  const a = s.entries[0]?.sets[0] || {}, tr = s.track || {};
  const sec = tr.sec || (a.min || 0) * 60, pace = a.km ? sec / a.km : null;
  const rows = [];
  if (r.km && a.km) rows.push([a.km >= r.km * 0.92, `Strecke ${fmtDec(a.km, 2)} km`, a.km >= r.km * 0.92 ? '' : `geplant ${fmtDec(r.km, 1)} km`]);
  if (r.min && !r.km) rows.push([a.min >= r.min * 0.9, `Dauer ${a.min} min`, a.min >= r.min * 0.9 ? '' : `geplant ${r.min} min`]);
  // Pace nur bei gleichmäßigen Läufen sinnvoll (bei Intervallen zählt der Schnitt nicht)
  if (r.pace && pace && hasPace(r.act) && ['easy', 'long', 'recovery', 'race'].includes(r.type)) {
    const ok = pace >= r.pace[0] - 8 && pace <= r.pace[1] + 8;
    rows.push([ok, `Ø ${fmtPace(pace)} min/km`, ok ? '' : pace < r.pace[0] ? 'schneller als geplant' : 'langsamer als geplant']);
  }
  if (r.hr && tr.hrAvg && ['easy', 'long', 'recovery', 'race'].includes(r.type)) {
    const ok = (!r.hr[0] || tr.hrAvg >= r.hr[0] - 3) && (!r.hr[1] || tr.hrAvg <= r.hr[1] + 3);
    rows.push([ok, `Ø Puls ${tr.hrAvg}`, ok ? '' : r.hr[1] && tr.hrAvg > r.hr[1] ? 'über der Zone – nächstes Mal ruhiger' : 'unter der Zone']);
  }
  return `<div class="run-cmp"><p class="eyebrow" style="margin:12px 0 6px">${ICON.check} Erledigt · ${fmtDur(sec)}</p>
    ${rows.map(([ok, t, h]) => `<div class="cmp-row ${ok ? 'ok' : 'off'}"><span>${ok ? '✓' : '!'}</span><b>${esc(t)}</b>${h ? `<span class="small muted">${esc(h)}</span>` : ''}</div>`).join('')}</div>`;
}

// Formular für eine Ausdauer-Einheit. onSave(run), onBack() zeichnet das vorige Fenster wieder.
function runSpecSheet(orig, onSave, onBack) {
  const P = runProfile(), race = raceOf(runProgram());
  const r = { act: 'laufen', type: 'easy', zone: 'Z2', km: '', min: '', desc: '', ...(orig || {}) };
  let paceTxt = r.pace ? r.pace.map(fmtPace) : ['', ''], hrTxt = r.hr ? r.hr.map(v => v ?? '') : ['', ''];
  const fill = () => {
    const t = zoneTarget(P, r.zone, race);
    paceTxt = t.pace && hasPace(r.act) ? t.pace.map(fmtPace) : ['', ''];
    hrTxt = t.hr ? t.hr.map(v => v ?? '') : ['', ''];
  };
  if (!orig) fill();
  const zones = ['', 'Z1', 'Z2', 'Z3', 'Z4', 'Z5', ...(race || r.zone === 'RT' ? ['RT'] : [])];
  const draw = body => {
    body.innerHTML = `<div class="sheet-grip"></div>
      <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg" style="margin:0">${orig ? 'Einheit ändern' : 'Ausdauer-Einheit'}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
      <div class="out-acts">${OUTDOOR.map(a => `<button class="out-act ${a.id === r.act ? 'on' : ''}" data-act="${a.id}">${img(a)}<span>${a.name}</span></button>`).join('')}</div>
      <p class="eyebrow" style="margin:16px 0 6px">Art</p>
      <div class="chips">${Object.entries(RUN_TYPES).filter(([k]) => k !== 'other').map(([k, t]) => `<button class="chip ${r.type === k ? 'on' : ''}" data-rt="${k}">${t.label}</button>`).join('')}</div>
      <div class="od-grid" style="margin-top:12px">
        <label class="field"><span class="eyebrow">Strecke</span><span class="od-in"><input class="input" id="rsKm" type="number" inputmode="decimal" step="any" min="0" value="${r.km || ''}" placeholder="10"><span class="muted">km</span></span></label>
        <label class="field"><span class="eyebrow">oder Dauer</span><span class="od-in"><input class="input" id="rsMin" type="number" inputmode="numeric" min="0" value="${r.min || ''}" placeholder="45"><span class="muted">min</span></span></label>
      </div>
      <p class="eyebrow" style="margin:6px 0 6px">Pulszone</p>
      <div class="seg zone-seg">${zones.map(z => `<button class="${(r.zone || '') === z ? 'on' : ''}" data-z="${z}">${z || '–'}</button>`).join('')}</div>
      ${!thresholdPace(P) && !thresholdHr(P) ? `<p class="tiny-hint">Mit deinen <button class="link-btn lime" id="rsProf">Leistungsdaten</button> füllt die App Pace und Puls zur Zone automatisch aus.</p>` : ''}
      <div class="od-grid" style="margin-top:10px">
        ${hasPace(r.act) ? `<label class="field"><span class="eyebrow">Pace (min/km)</span><span class="od-in"><input class="input" id="rsP0" inputmode="numeric" placeholder="5:30" value="${esc(paceTxt[0])}"><span class="muted">–</span><input class="input" id="rsP1" inputmode="numeric" placeholder="5:45" value="${esc(paceTxt[1])}"></span></label>` : ''}
        <label class="field"><span class="eyebrow">Puls (bpm)</span><span class="od-in"><input class="input" id="rsH0" type="number" inputmode="numeric" placeholder="140" value="${hrTxt[0]}"><span class="muted">–</span><input class="input" id="rsH1" type="number" inputmode="numeric" placeholder="155" value="${hrTxt[1]}"></span></label>
      </div>
      <label class="field"><span class="eyebrow">Ablauf <span class="muted">(optional)</span></span><textarea class="input" id="rsDesc" rows="2" maxlength="300" placeholder="z. B. 2 km Einlaufen, 3×2 km Z4, 2' Trabpause, 2 km Auslaufen">${esc(r.desc || '')}</textarea></label>
      <p class="small" id="rsErr" style="color:var(--hot);min-height:1.2em;margin:4px 0 0"></p>
      <button class="btn btn-lime btn-block" id="rsSave">Übernehmen</button>
      ${onBack ? '<button class="btn btn-ghost btn-block" id="rsBack" style="margin-top:8px">Zurück</button>' : ''}`;
    const keep = () => {
      r.km = $('#rsKm', body).value; r.min = $('#rsMin', body).value; r.desc = $('#rsDesc', body).value;
      if ($('#rsP0', body)) paceTxt = [$('#rsP0', body).value, $('#rsP1', body).value];
      hrTxt = [$('#rsH0', body).value, $('#rsH1', body).value];
    };
    $$('[data-act]', body).forEach(b => b.onclick = () => { keep(); r.act = b.dataset.act; if (!hasPace(r.act)) paceTxt = ['', '']; else if (!paceTxt[0]) fill(); draw(body); });
    $$('[data-rt]', body).forEach(b => b.onclick = () => { keep(); r.type = b.dataset.rt; const z = RUN_TYPES[r.type].zone; if (z && (z !== 'RT' || race)) { r.zone = z; fill(); } draw(body); });
    $$('[data-z]', body).forEach(b => b.onclick = () => { keep(); r.zone = b.dataset.z; fill(); draw(body); });
    $('#rsProf', body)?.addEventListener('click', () => { keep(); runProfileSheet(() => runSpecSheet({ ...r, pace: null, hr: null }, onSave, onBack)); });
    $('#rsBack', body)?.addEventListener('click', () => onBack());
    $('#rsSave', body).onclick = () => {
      keep();
      const km = parseFloat(String(r.km).replace(',', '.')) || 0, min = Math.round(+r.min) || 0;
      if (!km && !min && !r.desc.trim()) { $('#rsErr', body).textContent = 'Gib eine Strecke, Dauer oder einen Ablauf ein.'; return; }
      const p = paceTxt.map(parseDur), h = hrTxt.map(v => Math.round(+v) || null);
      onSave({
        act: r.act, type: r.type, ...(km ? { km: +km.toFixed(2) } : {}), ...(min ? { min } : {}), ...(r.zone ? { zone: r.zone } : {}),
        ...(hasPace(r.act) && p[0] && p[1] ? { pace: [Math.min(p[0], p[1]), Math.max(p[0], p[1])] } : {}),
        ...(h[0] || h[1] ? { hr: h } : {}), ...(r.desc.trim() ? { desc: r.desc.trim() } : {}),
      });
    };
  };
  openSheet('', draw);
}

// Termin anlegen/ändern: einmalig (Datum) oder jede Woche (Wochentage, mit optionaler Pause)
function eventSheet(orig, redraw) {
  const isRec = !!orig?.id && trainEvents().some(e => e.id === orig.id);
  const e = { text: '', days: [], hard: true, pause: null, ...(orig || {}) };
  let date = orig?.date || todayKey();
  const days = new Set(e.days || []);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg" style="margin:0">${isRec ? 'Termin ändern' : 'Termin'}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <div class="field"><label for="evText">Was?</label><input id="evText" class="input" maxlength="50" placeholder="z. B. Fußballspiel, Spinning-Kurs" value="${esc(e.text)}" autocomplete="off"></div>
    <p class="eyebrow">Jede Woche</p>
    <div class="tp-days tp-wd">${DAY_SHORT.map((d, i) => `<button class="chip ${days.has(i) ? 'on' : ''}" data-evd="${i}" aria-pressed="${days.has(i)}"><b>${d}</b></button>`).join('')}</div>
    <div id="evOnce" ${days.size ? 'hidden' : ''}><div class="field" style="margin-top:12px"><label for="evDate">Oder einmalig am</label><input id="evDate" class="input" type="date" value="${date}"></div></div>
    <div id="evPause" ${days.size ? '' : 'hidden'}><p class="eyebrow" style="margin-top:14px">Pause <span class="muted">(optional, z. B. Winterpause)</span></p>
      <div class="od-grid"><label class="field"><span class="eyebrow">von</span><input id="evP0" class="input" type="date" value="${e.pause?.from || ''}"></label><label class="field"><span class="eyebrow">bis</span><input id="evP1" class="input" type="date" value="${e.pause?.to || ''}"></label></div></div>
    <button class="toggle-row" id="evHard" style="margin-top:12px" aria-pressed="${!!e.hard}"><span><b>Harte Belastung</b><span class="small muted" style="display:block">Sprints, Spiel, Wettkampf – der Laufplan hält den Tag davor locker</span></span><span class="switch ${e.hard ? 'on' : ''}"></span></button>
    <p class="small" id="evErr" style="color:var(--hot);min-height:1.2em;margin:6px 0 0"></p>
    <button class="btn btn-lime btn-block" id="evSave">Speichern</button>
    ${isRec ? '<button class="btn btn-block btn-danger" id="evDel" style="background:transparent;margin-top:6px">Termin löschen</button>' : ''}`, body => {
    $$('[data-evd]', body).forEach(b => b.onclick = () => {
      const i = +b.dataset.evd; if (days.has(i)) days.delete(i); else days.add(i);
      b.classList.toggle('on', days.has(i)); b.setAttribute('aria-pressed', days.has(i));
      $('#evOnce', body).hidden = days.size > 0; $('#evPause', body).hidden = !days.size;
    });
    $('#evHard', body).onclick = ev => { e.hard = !e.hard; $('.switch', ev.currentTarget).classList.toggle('on', e.hard); ev.currentTarget.setAttribute('aria-pressed', e.hard); };
    $('#evSave', body).onclick = () => {
      const text = $('#evText', body).value.trim();
      if (!text) { $('#evErr', body).textContent = 'Wie heißt der Termin?'; $('#evText', body).focus(); return; }
      if (days.size) {
        const p0 = $('#evP0', body).value, p1 = $('#evP1', body).value;
        const item = { id: isRec ? e.id : db.uid(), text, days: [...days].sort(), hard: !!e.hard, ...(p0 ? { pause: { from: p0, to: p1 && p1 >= p0 ? p1 : p0 } } : {}) };
        saveTrainEvents(isRec ? trainEvents().map(x => x.id === item.id ? item : x) : [...trainEvents(), item]);
        toast(`${text}: jede Woche ${daysText(item.days)}`);
      } else {
        date = $('#evDate', body).value || date;
        if (isRec) saveTrainEvents(trainEvents().filter(x => x.id !== e.id));
        saveTrainPlan([...myTrainPlan(), { id: db.uid(), date, kind: 'event', text, hard: !!e.hard }]);
        toast('Termin eingetragen');
      }
      closeSheet(); redraw?.();
    };
    $('#evDel', body)?.addEventListener('click', () => {
      if (!confirm(`„${e.text}“ aus dem Trainingsplan löschen?`)) return;
      saveTrainEvents(trainEvents().filter(x => x.id !== e.id)); closeSheet(); toast('Termin gelöscht'); redraw?.();
    });
  });
}

// Leistungsdaten: Grundlage für Zonen, Laufplan und die Auswertung importierter Läufe
function zonesTableHtml(P) {
  const zs = runZones(P);
  if (!zs[0].pace && !zs[0].hr) return '<p class="small muted">Noch keine Zonen – trag mindestens Schwellen-Pace, Schwellenpuls oder einen Wettkampf ein.</p>';
  return `<table class="info-table zone-table"><thead><tr><th>Zone</th><th>Pace</th><th>Puls</th></tr></thead><tbody>
    ${zs.map(z => `<tr><td><span class="zone-tag z-${z.k}">${z.k}</span> ${esc(z.name)}<span class="small muted" style="display:block">${esc(z.use)}</span></td><td>${z.pace ? `${fmtPace(z.pace[0])}–${fmtPace(z.pace[1])}` : '–'}</td><td>${z.hr ? (z.hr[0] ? `${z.hr[0]}–${z.hr[1]}` : `< ${z.hr[1]}`) : '–'}</td></tr>`).join('')}
  </tbody></table>`;
}
function runProfileSheet(onDone) {
  const P = { ...runProfile() };
  const raceK = () => RACE_DISTS.find(d => Math.abs(d.km - (+P.raceKm || 0)) < 0.05)?.k || '';
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:6px"><h2 class="h-display h-lg" style="margin:0">Leistungsdaten</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="small muted" style="margin:0 0 12px">Findest du in Garmin Connect unter „Leistungsstatistiken“ (Laktatschwelle, VO2max). Je mehr du einträgst, desto genauer werden Zonen und Plan.</p>
    <div class="od-grid">
      <label class="field"><span class="eyebrow">Schwellen-Pace</span><span class="od-in"><input class="input" id="rpT" inputmode="numeric" placeholder="4:33" value="${P.thrPace ? fmtPace(P.thrPace) : ''}"><span class="muted">/km</span></span></label>
      <label class="field"><span class="eyebrow">Schwellenpuls</span><span class="od-in"><input class="input" id="rpL" type="number" inputmode="numeric" placeholder="179" value="${P.lthr || ''}"><span class="muted">bpm</span></span></label>
      <label class="field"><span class="eyebrow">Max. Puls</span><span class="od-in"><input class="input" id="rpM" type="number" inputmode="numeric" placeholder="203" value="${P.hfmax || ''}"><span class="muted">bpm</span></span></label>
      <label class="field"><span class="eyebrow">VO2max</span><input class="input" id="rpV" type="number" inputmode="numeric" placeholder="52" value="${P.vo2 || ''}"></label>
    </div>
    <p class="eyebrow" style="margin-top:6px">Letzter Wettkampf <span class="muted">(optional)</span></p>
    <div class="chips" id="rpRace">${RACE_DISTS.map(d => `<button class="chip ${raceK() === d.k ? 'on' : ''}" data-rk="${d.km}">${d.label}</button>`).join('')}</div>
    <label class="field" style="margin-top:10px"><span class="eyebrow">Zeit</span><input class="input" id="rpRT" inputmode="numeric" placeholder="1:44:19" value="${P.raceSec ? fmtDur(P.raceSec) : ''}"></label>
    <p class="eyebrow section">Deine Zonen</p>
    <div id="rpZones">${zonesTableHtml(P)}</div>
    <p class="tiny-hint">Pace aus der Schwellen-Pace, sonst aus dem Wettkampf oder grob aus der VO2max. Puls aus dem Schwellenpuls, sonst 88 % vom Maximalpuls. Bei lockeren Läufen gilt: Puls schlägt Pace.</p>
    <button class="btn btn-lime btn-block section" id="rpSave">Speichern</button>`, body => {
    const read = () => {
      P.thrPace = parseDur($('#rpT', body).value) || null; if (P.thrPace && P.thrPace > 900) P.thrPace = null;
      P.lthr = Math.round(+$('#rpL', body).value) || null; P.hfmax = Math.round(+$('#rpM', body).value) || null; P.vo2 = +$('#rpV', body).value || null;
      P.raceSec = parseDur($('#rpRT', body).value.includes(':') ? $('#rpRT', body).value : '') || null;
      $('#rpZones', body).innerHTML = zonesTableHtml(P);
    };
    $$('input', body).forEach(i => i.oninput = read);
    $$('[data-rk]', body).forEach(b => b.onclick = () => { P.raceKm = +P.raceKm === +b.dataset.rk ? null : +b.dataset.rk; $$('[data-rk]', body).forEach(x => x.classList.toggle('on', +x.dataset.rk === +P.raceKm)); read(); });
    $('#rpSave', body).onclick = () => {
      read();
      db.setSetting('runProfile', Object.fromEntries(Object.entries(P).filter(([, v]) => v != null && v !== '')));
      toast('Leistungsdaten gespeichert');
      if (onDone) onDone(); else { closeSheet(); route(); }
    };
  });
}

// Laufplan auf ein Event hin: Karte unter „Meine Pläne“
const progEntries = id => myTrainPlan().filter(x => x.prog === id).sort((a, b) => a.date < b.date ? -1 : 1);
function runProgramCard() {
  const pg = runProgram();
  if (!pg) return `<div class="card run-goal"><p class="eyebrow">Laufplan</p><div class="h-display h-md">Für ein Event trainieren</div>
    <p class="small muted" style="margin:6px 0 0">Datum, Zielzeit und dein Fitnessstand – die App plant jede Woche mit Art, Länge, Pulszone und Pace. Feste Termine wie ein Fußballspiel werden eingeplant.</p>
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn btn-lime" id="rpNew" style="flex:1">${ICON.flag} Laufplan erstellen</button><button class="btn btn-ghost" id="rpZones" style="flex:1">Meine Zonen</button></div></div>`;
  const t = todayKey(), left = diffDays(t, pg.date), wk = Math.min(pg.weeks, Math.max(1, Math.floor(diffDays(pg.start, t) / 7) + 1));
  const wsK = weekStartOf(t), weK = addDays(wsK, 6);
  const plannedKm = progEntries(pg.id).filter(x => x.date >= wsK && x.date <= weK && x.run.type !== 'race').reduce((a, x) => a + (x.run.km || 0), 0);
  const doneKm = db.sessions().filter(s => s.finished && s.outdoor && s.entries[0]?.exId === 'laufen' && keyOf(new Date(s.date)) >= wsK && keyOf(new Date(s.date)) <= weK).reduce((a, s) => a + (s.entries[0].sets[0].km || 0), 0);
  const ph = pg.phases.find(p => wk >= p[1] && wk <= p[2])?.[0] || '';
  const past = left < 0;
  return `<div class="card run-goal"><div class="row between"><p class="eyebrow" style="margin:0">Laufplan</p><button class="icon-btn" id="rpZones" aria-label="Zonen und Leistungsdaten">${ICON.info}</button></div>
    <div class="h-display h-md" style="margin-top:4px">${esc(pg.name)}</div>
    <div class="small muted">${fmtKey(pg.date)} · ${esc(distLabel(pg.km))} · Ziel ${fmtDur(pg.targetSec)}${pg.predicted ? ' (Prognose)' : ''}</div>
    ${past ? '<p class="small" style="margin:10px 0 0">Das Event ist vorbei – erstelle einen neuen Plan fürs nächste Ziel.</p>' : `<div class="run-kv" style="margin-top:12px">
      <div><b>${left}</b><span>${left === 1 ? 'Tag' : 'Tage'} noch</span></div>
      <div><b>${wk}/${pg.weeks}</b><span>${esc(ph)}</span></div>
      <div><b>${fmtDec(doneKm, 1)}<small>/${fmtDec(plannedKm, 0)}</small></b><span>km diese Woche</span></div></div>
      <div class="km-bar"><i style="width:${plannedKm ? Math.min(100, doneKm / plannedKm * 100) : 0}%"></i></div>`}
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn btn-lime" id="rpView" style="flex:1">${ICON.list} Plan ansehen</button><button class="btn btn-ghost" id="rpNew" style="flex:1">${past ? 'Neuer Plan' : 'Anpassen'}</button></div></div>`;
}
function bindRunProgramCard(root) {
  $('#rpNew', root)?.addEventListener('click', () => runProgramWizard());
  $('#rpZones', root)?.addEventListener('click', () => runProfileSheet());
  $('#rpView', root)?.addEventListener('click', () => runProgramSheet());
}
function runProgramSheet() {
  const pg = runProgram(); if (!pg) return;
  const all = progEntries(pg.id), t = todayKey();
  const cur = Math.max(1, Math.floor(diffDays(pg.start, t) / 7) + 1);
  const weeks = Array.from({ length: pg.weeks }, (_, i) => i + 1);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:6px"><h2 class="h-display h-lg" style="margin:0">${esc(pg.name)}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="small muted" style="margin:0 0 10px">${fmtKey(pg.date)} · ${esc(distLabel(pg.km))} · Ziel ${fmtDur(pg.targetSec)} · Renntempo ${fmtPace(pg.targetSec / pg.km)} min/km</p>
    <div class="chips" style="margin-bottom:10px">${pg.phases.map(p => `<span class="chip">${esc(p[0])} · W${p[1]}${p[2] > p[1] ? `–${p[2]}` : ''}</span>`).join('')}</div>
    ${weeks.map(w => {
      const items = all.filter(x => x.wk === w);
      const km = items.filter(x => x.run?.type !== 'race').reduce((a, x) => a + (x.run?.km || 0), 0);
      const label = items[0]?.ph || `Woche ${w}`;
      const extra = items.length ? [...new Set(items.map(x => x.date))] : [];
      const evs = extra.flatMap(k => trainItemsOf(k).filter(i => i.kind === 'event'));
      return `<div class="card mp-day ${w === cur ? 'today' : ''} ${w < cur ? 'past' : ''}" id="rpw-${w}">
        <div class="mp-dhead"><span><b>${esc(label)}</b></span><span class="small muted">${fmtDec(km, 0)} km</span></div>
        ${items.length ? items.map(x => `<div class="rp-row"><span class="rp-d">${DAY_SHORT[dayIdxOf(x.date)]} ${parseKey(x.date).getDate()}.${parseKey(x.date).getMonth() + 1}.</span>${trainRow(x, 'mp-item tp-item')}</div>`).join('') : '<p class="small muted" style="margin:4px 0 0">Schon vorbei – ältere Wochen werden nach 8 Wochen aufgeräumt.</p>'}
        ${evs.length ? `<p class="small muted" style="margin:6px 0 0">${ICON.cal} ${esc([...new Set(evs.map(e => e.text))].join(', '))}</p>` : ''}</div>`;
    }).join('')}
    <button class="btn btn-ghost btn-block" id="rpZ2" style="margin-top:8px">Zonen & Leistungsdaten</button>
    <button class="btn btn-block btn-danger" id="rpDel" style="background:transparent;margin-top:6px">Laufplan beenden</button>`, body => {
    bindTrainPlan(body, () => runProgramSheet());
    $('#rpZ2', body).onclick = () => runProfileSheet(() => runProgramSheet());
    $('#rpDel', body).onclick = () => {
      if (!confirm('Laufplan beenden? Die geplanten Läufe verschwinden aus dem Trainingsplan, deine erledigten Trainings bleiben.')) return;
      saveTrainPlan(myTrainPlan().filter(x => x.prog !== pg.id)); db.setSetting('runProgram', null);
      closeSheet(); toast('Laufplan beendet'); route();
    };
    $(`#rpw-${cur}`, body)?.scrollIntoView({ block: 'start' });
  });
}
// Assistent: Ziel → Fitnessstand → Wochenstruktur → Plan
function runProgramWizard() {
  const pg = runProgram(), P0 = runProfile();
  const hardEv = trainEvents().filter(e => e.hard);
  const recentLong = Math.max(0, ...db.sessions().filter(s => s.outdoor && s.entries[0]?.exId === 'laufen' && Date.now() - new Date(s.date) < 42 * 86400000).map(s => s.entries[0].sets[0].km || 0));
  const o = {
    name: pg?.name || '', date: pg?.date || addDays(todayKey(), 16 * 7), km: pg?.km || 21.0975, target: pg && !pg.predicted ? fmtDur(pg.targetSec) : '',
    start: todayKey(), days: new Set(pg?.days || [0, 1, 2, 4]), longDay: pg?.longDay ?? 0, qual: new Set(pg?.qualDays || [1]),
    hard: new Set(pg?.hardDays || hardEv.flatMap(e => e.days)), hardName: pg?.hardName || hardEv[0]?.text || '',
    startLong: recentLong ? Math.round(recentLong) : '',
    P: { ...P0 },
  };
  const draw = body => {
    const P = o.P, T = thresholdPace(P), pred = predictSec(P, o.km);
    const N = o.date > o.start ? planWeeks(o.start, o.date) : 0;
    body.innerHTML = `<div class="sheet-grip"></div>
      <div class="row between" style="margin-bottom:6px"><h2 class="h-display h-lg" style="margin:0">Laufplan</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
      <p class="eyebrow section" style="margin-top:6px">1 · Ziel</p>
      <div class="field"><label for="wzName">Event</label><input id="wzName" class="input" maxlength="50" placeholder="z. B. Halbmarathon Hannover" value="${esc(o.name)}" autocomplete="off"></div>
      <div class="chips">${RACE_DISTS.map(d => `<button class="chip ${Math.abs(d.km - o.km) < 0.05 ? 'on' : ''}" data-wd="${d.km}">${d.label}</button>`).join('')}</div>
      <div class="od-grid" style="margin-top:10px">
        <label class="field"><span class="eyebrow">Datum</span><input id="wzDate" class="input" type="date" value="${o.date}" min="${addDays(todayKey(), 21)}"></label>
        <label class="field"><span class="eyebrow">Zielzeit</span><input id="wzTarget" class="input" inputmode="numeric" placeholder="${pred ? fmtDur(pred) : '1:35:00'}" value="${esc(o.target)}"></label>
      </div>
      ${pred ? `<p class="tiny-hint" style="margin-top:0">Prognose aus deinen Daten: ${fmtDur(pred)} (${fmtPace(pred / o.km)} min/km). Leer lassen = Prognose als Ziel.</p>` : ''}
      <p class="eyebrow section">2 · Fitnessstand</p>
      <div class="od-grid">
        <label class="field"><span class="eyebrow">Schwellen-Pace</span><span class="od-in"><input class="input" id="wzT" inputmode="numeric" placeholder="4:33" value="${P.thrPace ? fmtPace(P.thrPace) : ''}"><span class="muted">/km</span></span></label>
        <label class="field"><span class="eyebrow">Schwellenpuls</span><span class="od-in"><input class="input" id="wzL" type="number" inputmode="numeric" placeholder="179" value="${P.lthr || ''}"><span class="muted">bpm</span></span></label>
        <label class="field"><span class="eyebrow">Max. Puls</span><span class="od-in"><input class="input" id="wzM" type="number" inputmode="numeric" placeholder="203" value="${P.hfmax || ''}"><span class="muted">bpm</span></span></label>
        <label class="field"><span class="eyebrow">VO2max</span><input class="input" id="wzV" type="number" inputmode="numeric" placeholder="52" value="${P.vo2 || ''}"></label>
        <label class="field"><span class="eyebrow">Längster Lauf zuletzt</span><span class="od-in"><input class="input" id="wzLong" type="number" inputmode="decimal" placeholder="14" value="${o.startLong}"><span class="muted">km</span></span></label>
      </div>
      ${!T ? '<p class="tiny-hint" style="margin-top:0">Mindestens Schwellen-Pace oder VO2max – oder einen Wettkampf unter „Zonen & Leistungsdaten“.</p>' : ''}
      <p class="eyebrow section">3 · Wochenstruktur</p>
      <p class="small muted" style="margin:-4px 0 8px">An welchen Tagen läufst du?</p>
      <div class="tp-days tp-wd">${DAY_SHORT.map((d, i) => `<button class="chip ${o.days.has(i) ? 'on' : ''}" data-wday="${i}"><b>${d}</b></button>`).join('')}</div>
      <p class="small muted" style="margin:12px 0 8px">Longrun am</p>
      <div class="tp-days tp-wd">${DAY_SHORT.map((d, i) => `<button class="chip ${o.longDay === i ? 'on' : ''}" data-wlong="${i}" ${o.days.has(i) ? '' : 'disabled'}><b>${d}</b></button>`).join('')}</div>
      <p class="small muted" style="margin:12px 0 8px">Tempo-/Intervalltag <span class="muted">(1–2)</span></p>
      <div class="tp-days tp-wd">${DAY_SHORT.map((d, i) => `<button class="chip ${o.qual.has(i) ? 'on' : ''}" data-wq="${i}" ${o.days.has(i) && i !== o.longDay ? '' : 'disabled'}><b>${d}</b></button>`).join('')}</div>
      <p class="small muted" style="margin:12px 0 8px">Feste harte Termine <span class="muted">(z. B. Fußballspiel)</span></p>
      <div class="tp-days tp-wd">${DAY_SHORT.map((d, i) => `<button class="chip ${o.hard.has(i) ? 'on' : ''}" data-wh="${i}"><b>${d}</b></button>`).join('')}</div>
      ${o.hard.size ? `<input id="wzHardName" class="input" style="margin-top:8px" maxlength="40" placeholder="Name, z. B. Fußballspiel" value="${esc(o.hardName)}">` : ''}
      ${[...o.qual].some(q => o.hard.has((q + 1) % 7)) ? '<p class="tiny-hint" style="color:var(--warn)">Ein Tempotag liegt direkt vor einem harten Termin – besser einen anderen Tag wählen.</p>' : ''}
      <div class="info-box section">${N >= 4 ? `<b>${N} Wochen</b> bis zum Event · ${o.days.size} Läufe pro Woche · Longrun bis ${Math.max(o.km <= 6 ? 12 : o.km <= 12 ? 16 : o.km <= 25 ? 22 : 32, +o.startLong || 0)} km. Alle 4 Wochen eine Entlastungswoche, am Ende Tapering.` : 'Wähle ein Datum mindestens 4 Wochen in der Zukunft.'}</div>
      <p class="small" id="wzErr" style="color:var(--hot);min-height:1.2em;margin:6px 0 0"></p>
      <button class="btn btn-lime btn-block" id="wzGo">${pg ? 'Plan neu berechnen' : 'Plan erstellen'}</button>
      <p class="tiny-hint">Die Einheiten landen im Trainingsplan (Home und Woche). Jede einzelne kannst du danach verschieben oder ändern. ${pg ? 'Neu berechnen ersetzt die noch offenen Läufe des alten Plans.' : ''}</p>`;
    const keep = () => {
      o.name = $('#wzName', body).value; o.date = $('#wzDate', body).value || o.date; o.target = $('#wzTarget', body).value;
      P.thrPace = parseDur($('#wzT', body).value) || P.thrPace || null; if (!$('#wzT', body).value) P.thrPace = null;
      P.lthr = Math.round(+$('#wzL', body).value) || null; P.hfmax = Math.round(+$('#wzM', body).value) || null; P.vo2 = +$('#wzV', body).value || null;
      o.startLong = $('#wzLong', body).value; if ($('#wzHardName', body)) o.hardName = $('#wzHardName', body).value;
    };
    const tog = (set, i) => { if (set.has(i)) set.delete(i); else set.add(i); };
    $$('[data-wd]', body).forEach(b => b.onclick = () => { keep(); o.km = +b.dataset.wd; draw(body); });
    $$('[data-wday]', body).forEach(b => b.onclick = () => { keep(); const i = +b.dataset.wday; tog(o.days, i); if (!o.days.has(o.longDay)) o.longDay = [...o.days].sort((a, c) => c - a)[0] ?? 0; o.qual.delete(o.longDay); [...o.qual].forEach(q => { if (!o.days.has(q)) o.qual.delete(q); }); draw(body); });
    $$('[data-wlong]', body).forEach(b => b.onclick = () => { keep(); o.longDay = +b.dataset.wlong; o.qual.delete(o.longDay); draw(body); });
    $$('[data-wq]', body).forEach(b => b.onclick = () => { keep(); const i = +b.dataset.wq; if (!o.qual.has(i) && o.qual.size >= 2) return; tog(o.qual, i); draw(body); });
    $$('[data-wh]', body).forEach(b => b.onclick = () => { keep(); tog(o.hard, +b.dataset.wh); draw(body); });
    ['#wzT', '#wzL', '#wzM', '#wzV', '#wzDate'].forEach(s => $(s, body).onchange = () => { keep(); draw(body); });
    $('#wzGo', body).onclick = () => {
      keep();
      const err = m => { $('#wzErr', body).textContent = m; };
      if (o.days.size < 2) return err('Wähle mindestens 2 Lauftage.');
      if (!o.days.has(o.longDay)) return err('Der Longrun-Tag muss ein Lauftag sein.');
      const targetSec = o.target.trim() ? parseDur(o.target.includes(':') ? o.target : '') : null;
      if (o.target.trim() && !targetSec) return err('Zielzeit bitte als h:mm:ss, z. B. 1:35:00.');
      let res;
      try {
        res = buildRunPlan({ name: o.name.trim(), date: o.date, km: o.km, targetSec, profile: P, start: o.start, days: [...o.days], longDay: o.longDay, qualDays: [...o.qual], hardDays: [...o.hard], hardName: o.hardName.trim(), startLong: +String(o.startLong).replace(',', '.') || 0 });
      } catch (e) { return err(e.message); }
      const id = db.uid();
      // Leistungsdaten merken, offene Läufe eines alten Plans ersetzen
      db.setSetting('runProfile', Object.fromEntries(Object.entries({ ...runProfile(), ...P }).filter(([, v]) => v != null && v !== '')));
      const keepList = myTrainPlan().filter(x => !(pg && x.prog === pg.id && x.date >= todayKey()));
      saveTrainPlan([...keepList, ...res.entries.map(e => ({ id: db.uid(), prog: id, ...e }))]);
      db.setSetting('runProgram', { id, ...res.meta });
      // Harte Termine als wiederkehrende Termine anlegen, falls noch nicht vorhanden
      const covered = new Set(trainEvents().filter(e => e.hard).flatMap(e => e.days));
      const missing = [...o.hard].filter(d => !covered.has(d));
      if (missing.length) saveTrainEvents([...trainEvents(), { id: db.uid(), text: o.hardName.trim() || 'Spiel', days: missing.sort(), hard: true }]);
      toast(`${res.meta.weeks} Wochen geplant – los geht's!`);
      route(); runProgramSheet();
    };
  };
  openSheet('', draw);
}

// ---------- Import aus Garmin Connect (GPX/TCX) ----------
// Garmin Connect (Website, auch am Handy im Browser): Aktivität öffnen → Zahnrad → „Als TCX exportieren“ oder „Als GPX exportieren“.
// Die Datei wird nur im Browser gelesen; gespeichert wird eine kompakte Zusammenfassung.
function pickTrackFiles(opts = {}) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.multiple = true; inp.hidden = true; inp.className = 'track-input'; // ohne accept: iOS graut .tcx sonst aus
  $$('.track-input').forEach(x => x.remove()); document.body.append(inp);
  inp.onchange = async () => {
    const files = [...inp.files]; inp.remove(); if (!files.length) return;
    const parsed = [];
    for (const f of files) {
      if (!/\.(gpx|tcx|xml)$/i.test(f.name)) { toast(`${f.name}: bitte eine GPX- oder TCX-Datei wählen (FIT geht nicht)`); continue; }
      if (f.size > 25e6) { toast(`${f.name} ist zu groß`); continue; }
      try { parsed.push({ t: parseTrack(await f.text()), name: f.name }); } catch (e) { toast(`${f.name}: ${e.message}`); }
    }
    if (parsed.length === 1) trackPreviewSheet(parsed[0].t, parsed[0].name, opts);
    else if (parsed.length > 1) {
      let n = 0, dup = 0;
      for (const p of parsed) { if (trackDup(p.t)) { dup++; continue; } saveTrackSession(p.t, p.t.sport || opts.spec?.act || 'laufen'); n++; }
      closeSheet(); toast(`${n} ${n === 1 ? 'Einheit' : 'Einheiten'} importiert${dup ? ` · ${dup} schon vorhanden` : ''}`); route();
    }
  };
  inp.click();
}
const trackDup = t => t.start && db.sessions().find(s => s.outdoor && Math.abs(new Date(s.date) - new Date(t.start)) < 3 * 60000);
function saveTrackSession(t, act, replaceId = null) {
  const start = t.start || new Date(Date.now() - t.sec * 1000).toISOString();
  const tr = Object.fromEntries(Object.entries({ sec: t.sec, elapsed: t.elapsed, gain: t.gain, loss: t.loss, hrAvg: t.hrAvg, hrMax: t.hrMax, hist: t.hist, cal: t.cal, cad: t.cad, splits: t.splits?.length ? t.splits : null, ser: Object.keys(t.ser || {}).length ? t.ser : null, poly: t.poly || null })
    .filter(([, v]) => v != null && v !== 0));
  const s = {
    id: replaceId || db.uid(), date: start, end: new Date(new Date(start).getTime() + (t.elapsed || t.sec) * 1000).toISOString(),
    templateId: null, finished: true, outdoor: true, src: 'datei', ...(t.title ? { title: t.title } : {}),
    entries: [{ exId: act, sets: [{ min: Math.max(1, Math.round(t.sec / 60)), ...(t.km ? { km: +t.km.toFixed(3) } : {}), done: true }] }],
    track: tr,
  };
  db.saveSession(s);
  return s.id;
}
function trackPreviewSheet(t, fileName, opts = {}) {
  let act = t.sport || opts.spec?.act || 'laufen';
  const dup = trackDup(t);
  const when = t.start ? `${fmtDateLong(t.start)}, ${fmtTime(t.start)} Uhr` : 'ohne Zeitangabe – heute';
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:6px"><p class="eyebrow" style="margin:0">Import · ${esc(fileName)}</p><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <h2 class="h-display h-lg" style="margin:0 0 4px">${esc(t.title || 'Neue Einheit')}</h2>
    <p class="small muted" style="margin:0 0 12px">${esc(when)}</p>
    ${t.poly ? routeSvg(t.poly) : ''}
    ${trackStatsHtml(t, act)}
    ${!t.sport ? '<p class="small" style="margin:12px 0 6px">Welche Sportart war das?</p>' : '<p class="eyebrow" style="margin:14px 0 6px">Sportart</p>'}
    <div class="out-acts">${OUTDOOR.map(a => `<button class="out-act ${a.id === act ? 'on' : ''}" data-act="${a.id}">${img(a)}<span>${a.name}</span></button>`).join('')}</div>
    ${dup ? `<div class="info-box" style="margin-top:12px">Zu dieser Uhrzeit ist schon eine Einheit eingetragen (${esc(sessionName(dup))}, ${esc(outdoorSummary(dup))}). Beim Speichern wird sie durch die Datei ersetzt.</div>` : ''}
    <button class="btn btn-lime btn-block section" id="tkSave">${dup ? 'Ersetzen' : 'Speichern'}</button>`, body => {
    $$('[data-act]', body).forEach(b => b.onclick = () => { act = b.dataset.act; $$('[data-act]', body).forEach(x => x.classList.toggle('on', x === b)); });
    $('#tkSave', body).onclick = () => {
      const id = saveTrackSession(t, act, dup?.id || null);
      toast(`${ex(act).name} importiert`); route(); sessionSheet(id);
    };
  });
}
function trackStatsHtml(t, act) {
  const a = ex(act), cad = t.cad ? (hasPace(act) && t.cad < 130 ? t.cad * 2 : t.cad) : null;
  const items = [
    t.km ? [distText(a, t.km), 'Strecke'] : null,
    [fmtDur(t.sec), 'Zeit'],
    t.km ? [paceText(a, t.sec / 60, t.km).replace(/ min\/km| km\/h| min\/100 m/, ''), a.unit === 'speed' ? 'Ø km/h' : a.unit === 'swim' ? 'Ø /100 m' : 'Ø min/km'] : null,
    t.hrAvg ? [t.hrAvg, 'Ø Puls'] : null, t.hrMax ? [t.hrMax, 'Max. Puls'] : null,
    t.gain ? [`${t.gain} m`, 'Anstieg'] : null, t.cal ? [t.cal, 'kcal'] : null, cad ? [cad, a.unit === 'speed' ? 'U/min' : 'Schritte/min'] : null,
  ].filter(Boolean);
  return `<div class="trk-stats">${items.map(([v, l]) => `<div><b>${esc(v)}</b><span>${l}</span></div>`).join('')}</div>`;
}
// Strecke als einfache Linie (ohne Kartenkacheln – es wird nichts an einen Kartendienst geschickt)
function routeSvg(poly) {
  const pts = decodePoly(poly); if (pts.length < 2) return '';
  const lat0 = pts.reduce((a, p) => a + p[0], 0) / pts.length, k = Math.cos(lat0 * Math.PI / 180);
  const xy = pts.map(([la, lo]) => [lo * k, -la]);
  const xs = xy.map(p => p[0]), ys = xy.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const W = 320, H = 190, pad = 14, sc = Math.min((W - 2 * pad) / ((maxX - minX) || 1e-9), (H - 2 * pad) / ((maxY - minY) || 1e-9));
  const ox = (W - (maxX - minX) * sc) / 2, oy = (H - (maxY - minY) * sc) / 2;
  const P = xy.map(([x, y]) => [ox + (x - minX) * sc, oy + (y - minY) * sc]);
  const d = 'M' + P.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L');
  const [s, e] = [P[0], P[P.length - 1]];
  return `<svg class="trk-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Streckenverlauf"><path d="${d}" class="trk-route"/><circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="5" class="trk-end"/><circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="5" class="trk-start"/></svg>`;
}
function trackChart(vals, { invert = false, fmt = v => v, label, cls = '', area = false, span = 10 }) {
  if (!vals) return '';
  const pts = vals.map((v, i) => [i, v]).filter(p => p[1] != null);
  if (pts.length < 4) return '';
  const sorted = pts.map(p => p[1]).sort((a, b) => a - b);
  let lo = sorted[Math.floor(sorted.length * 0.04)], hi = sorted[Math.max(0, Math.ceil(sorted.length * 0.96) - 1)];
  if (hi - lo < span) { const c = (hi + lo) / 2; lo = c - span / 2; hi = c + span / 2; }
  const W = 320, H = 64, n = Math.max(1, vals.length - 1);
  const y = v => { const f = (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo); return 4 + (invert ? f : 1 - f) * (H - 8); };
  const d = pts.map(([i, v], j) => `${j ? 'L' : 'M'}${(i / n * W).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const fill = area ? `<path d="${d}L${(pts[pts.length - 1][0] / n * W).toFixed(1)} ${H}L${(pts[0][0] / n * W).toFixed(1)} ${H}Z" class="trk-area"/>` : '';
  return `<div class="trk-chart"><div class="row between small"><span>${label}</span><span class="muted">${fmt(invert ? lo : hi)} … ${fmt(invert ? hi : lo)}</span></div>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="${cls}">${fill}<path d="${d}" class="trk-line"/></svg></div>`;
}
// Detailansicht einer importierten Einheit
function trackDetailSheet(id) {
  const s = db.sessions().find(x => x.id === id); if (!s) return;
  const act = s.entries[0]?.exId, a = ex(act), set = s.entries[0]?.sets[0] || {}, tr = s.track || {};
  const t = { ...tr, km: set.km, sec: tr.sec || set.min * 60 };
  const P = runProfile(), zs = zoneSeconds(tr.hist, hrBounds(P));
  const k = keyOf(new Date(s.date));
  const plan = trainItemsOf(k).flatMap(x => x.kind === 'run' ? [x.run] : x.kind === 'my' ? mpCardio(myPlans().find(p => p.id === x.ref)) : []).find(r => r.act === act);
  const splits = hasPace(act) ? (tr.splits || []) : [];
  const spPace = sp => sp[0] / ((sp[3] || 1000) / 1000);
  const best = splits.length ? Math.min(...splits.map(spPace)) : 0;
  const zTot = zs ? zs.reduce((x, y) => x + y, 0) : 0;
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:6px"><p class="eyebrow" style="margin:0">${fmtDateLong(s.date)} · ${fmtTime(s.date)} Uhr</p><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <h2 class="h-display h-xl" style="margin:4px 0 2px">${esc(a?.name || 'Ausdauer')}</h2>
    ${s.title ? `<p class="small muted" style="margin:0 0 10px">${esc(s.title)}</p>` : ''}
    ${tr.poly ? routeSvg(tr.poly) : ''}
    ${trackStatsHtml(t, act)}
    ${plan ? `<div class="card run-card section"><p class="eyebrow" style="margin:0 0 8px">Geplant</p>${runSpecHtml(plan)}${runCompareHtml(plan, s)}</div>` : ''}
    ${tr.ser ? `<div class="section">${hasPace(act) ? trackChart(tr.ser.p, { invert: true, fmt: fmtPace, label: 'Pace (min/km)', cls: 'c-pace', span: 40 }) : ''}${trackChart(tr.ser.h, { label: 'Puls (bpm)', cls: 'c-hr' })}${trackChart(tr.ser.e, { label: 'Höhe (m)', cls: 'c-ele', area: true })}</div>` : ''}
    ${zs ? `<div class="section"><p class="eyebrow">Zeit in Pulszonen</p>${zs.map((v, i) => `<div class="zone-row"><span class="zone-tag z-Z${i + 1}">Z${i + 1}</span><div class="zone-bar"><i class="z-Z${i + 1}" style="width:${zTot ? v / zTot * 100 : 0}%"></i></div><b>${fmtDur(v)}</b><span class="small muted">${zTot ? Math.round(v / zTot * 100) : 0} %</span></div>`).join('')}</div>`
      : tr.hist ? `<p class="tiny-hint section">Trag deine <button class="link-btn lime" id="tkProf">Leistungsdaten</button> ein, dann siehst du hier die Zeit je Pulszone.</p>` : ''}
    ${splits.length ? `<div class="section"><p class="eyebrow">Kilometer</p><div class="splits">
      <div class="split-row head"><span>km</span><span>Pace</span><span></span><span>Puls</span><span>Hm</span></div>
      ${splits.map((sp, i) => `<div class="split-row"><span>${sp[3] ? fmtDec(i + sp[3] / 1000, 2) : i + 1}</span><b>${fmtPace(spPace(sp))}</b><span class="split-bar"><i style="width:${best / spPace(sp) * 100}%"></i></span><span>${sp[1] || '–'}</span><span class="muted">${sp[2] > 0 ? '+' : ''}${sp[2]}</span></div>`).join('')}</div></div>` : ''}
    ${s.note ? `<p class="small" style="margin-top:14px">${esc(s.note)}</p>` : ''}
    <div class="row section" style="gap:8px"><button class="btn btn-ghost" id="tkEdit" style="flex:1">${ICON.edit} Bearbeiten</button><button class="btn btn-ghost" id="tkDel" style="flex:1;color:var(--hot)">${ICON.trash} Löschen</button></div>`, body => {
    $('#tkProf', body)?.addEventListener('click', () => runProfileSheet(() => trackDetailSheet(id)));
    $('#tkEdit', body).onclick = () => outdoorSheet(id);
    $('#tkDel', body).onclick = () => {
      if (!confirm('Diese Einheit endgültig löschen?')) return;
      db.deleteSession(id); closeSheet(); toast('Einheit gelöscht'); route();
    };
  });
}

// Freies Training: startet leer, Übungen kommen während des Trainings dazu.
function startFree() {
  if (db.activeSession()) { go('training'); return; }
  db.saveSession({ id: db.uid(), date: new Date().toISOString(), templateId: null, entries: [], finished: false });
  go('training');
}

function heroHtml(exIds, tag, title, action) {
  const pics = exIds.map(ex).filter(e => e && e.type !== 'cardio').slice(0, 3);
  return `<div class="hero">
    <div class="hero-imgs">${pics.map(e => img(e)).join('')}</div>
    <span class="tag">${esc(tag)}</span>
    <h2 class="h-display h-xl" style="margin:12px 0 0">${esc(title)}</h2>
    <ul class="mini-list">${exIds.map(id => `<li>${esc(ex(id)?.name || id)}</li>`).join('')}</ul>
    ${action}
  </div>`;
}

function pickTemplateSheet() {
  const plan = db.plan();
  openSheet(`<div class="sheet-grip"></div><h2 class="h-display h-lg" style="margin-bottom:14px">Was steht an?</h2>
    <div class="stack">
      ${plan ? Object.values(plan.templates).map(t => `<button class="card row between" data-tpl="${t.id}" style="text-align:left"><div><div class="h-display h-md">${esc(t.name)}</div><div class="small muted">${t.items.length} Übungen</div></div><div class="thumbs">${t.items.slice(0, 4).map(i => img(ex(i.exId))).join('')}</div></button>`).join('') : ''}
      ${myPlans().map(mp => `<button class="card row between" data-mp="${mp.id}" style="text-align:left"><div><div class="h-display h-md">${esc(mp.name)}</div><div class="small muted">Mein Plan · ${esc(mpSummary(mp))}</div></div><div class="thumbs">${mpPics(mp).map(e => img(e)).join('')}</div></button>`).join('')}
      <button class="btn btn-ghost btn-block" data-tpl="">Freies Training</button>
    </div>`, body => {
    $$('[data-tpl]', body).forEach(b => b.onclick = () => { closeSheet(); if (b.dataset.tpl) startSession(b.dataset.tpl); else startFree(); });
    $$('[data-mp]', body).forEach(b => b.onclick = () => { closeSheet(); startMyPlan(b.dataset.mp); });
  });
}

// ---------- Erholung je Muskel ----------
// Richtwert: Jeder Muskel hat eine Grund-Erholungszeit (MUSCLES.h). Sie wird nach
// der Belastung im Training skaliert: Hauptmuskel-Sätze zählen voll, Sätze, bei denen
// der Muskel nur mithilft, halb. Berücksichtigt werden die Trainings der letzten 7 Tage;
// der am wenigsten erholte Stand zählt.
const loadFactor = l => l <= 2 ? 0.6 : l <= 4 ? 0.85 : l <= 6 ? 1 : l <= 9 ? 1.2 : 1.35;
function recoveryByMuscle() {
  const now = Date.now();
  const recent = db.sessions().filter(s => s.finished && now - new Date(s.end || s.date) < 7 * 86400000);
  const out = {};
  for (const m of Object.keys(MUSCLES)) out[m] = { pct: 100, since: null, load: 0 };
  for (const s of recent) {
    const load = {};
    for (const e of s.entries) {
      const exO = ex(e.exId);
      const sets = exO?.outdoor ? Math.max(1, Math.round((e.sets[0]?.min || 0) / 20)) : e.sets.filter(isWork).length; if (!sets) continue;
      for (const [m, w] of Object.entries(musclesOf(exO))) load[m] = (load[m] || 0) + sets * w;
    }
    const h = (now - new Date(s.end || s.date)) / 3600000;
    for (const [m, l] of Object.entries(load)) {
      if (!MUSCLES[m]) continue;
      const pct = Math.max(0, Math.min(100, Math.round(h / (MUSCLES[m].h * loadFactor(l)) * 100)));
      const cur = out[m];
      if (!cur.since || pct < cur.pct || (pct === cur.pct && new Date(s.end || s.date) > new Date(cur.since))) out[m] = { pct, since: s.end || s.date, load: l };
    }
  }
  return out;
}
// Für Filter-Chips: der am wenigsten erholte Muskel einer Gruppe
function recoveryByGroup(rec = recoveryByMuscle()) {
  const out = {};
  for (const [m, r] of Object.entries(rec)) {
    const g = MUSCLES[m].group;
    if (r.since && (!out[g] || r.pct < out[g].pct)) out[g] = r;
  }
  return out;
}
// Erholung der Hauptmuskeln einer Übung (für die Übungswahl)
function exerciseRecovery(e, rec) {
  const main = Object.entries(musclesOf(e)).filter(([, w]) => w >= 1).map(([m]) => rec[m]).filter(r => r?.since);
  return main.length ? Math.min(...main.map(r => r.pct)) : null;
}
const recColor = p => p >= 90 ? 'var(--ok)' : p >= 50 ? 'var(--warn)' : 'var(--hot)';
function agoText(iso) {
  if (!iso) return 'nicht in den letzten 7 Tagen';
  const h = (Date.now() - new Date(iso)) / 3600000;
  if (h < 1) return 'gerade eben';
  if (h < 24) return `vor ${Math.round(h)} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'gestern' : `vor ${d} Tagen`;
}

// Körperfigur: jede Fläche ist ein Muskel (data-m), antippen öffnet die Details.
function bodyFigure(rec) {
  const f = m => `class="mus" data-m="${m}" fill="${recColor(rec[m].pct)}" fill-opacity="${rec[m].since ? .85 : .28}"`;
  const n = 'fill="var(--card-2)"';
  const cut = 'stroke="var(--card)" stroke-width="1.1" fill="none" pointer-events="none"';
  const mirror = (d, m) => `<path d="${d}" ${f(m)}/><path d="${d}" transform="translate(120 0) scale(-1 1)" ${f(m)}/>`;
  const ell = (cx, cy, rx, ry, m, rot = 0) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${rot ? `transform="rotate(${rot} ${cx} ${cy})"` : ''} ${m ? f(m) : n}/><ellipse cx="${120 - cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${rot ? `transform="rotate(${-rot} ${120 - cx} ${cy})"` : ''} ${m ? f(m) : n}/>`;
  const base = `<ellipse cx="60" cy="12" rx="7.5" ry="9" ${n}/><rect x="56" y="19" width="8" height="8" rx="3" ${n}/>
    ${ell(29.5, 72, 4, 11, null, 8)}<path d="M50 77 H70 L72 86 H48 Z" ${n}/>`;
  const front = `<g>${base}
    ${mirror('M55 23 Q49 25 44 28.5 L51 28.5 Q55 27 56.5 24 Z', 'nacken')}
    ${ell(36.5, 35, 4.5, 6.8, 'schulter_seite', 12)}${ell(42.5, 32.5, 4.3, 5.6, 'schulter_vorne')}
    ${mirror('M47 28 H59 V45 Q52 48 46.5 44 Q44 35 47 28 Z', 'brust')}
    ${ell(33.5, 50, 4.8, 10, 'bizeps', 10)}
    <rect x="50" y="49" width="20" height="28" rx="7" ${f('bauch')}/><path d="M60 50 V76 M51 58.5 H69 M51 67.5 H69" ${cut}/>
    ${mirror('M48 78 L57 80 L52.5 88 Z', 'hueftbeuger')}
    ${ell(44, 86, 3.4, 6.5, 'abduktoren', 8)}
    ${ell(52, 104, 6.6, 15, 'quadrizeps')}${ell(57.6, 100, 2.4, 10, 'adduktoren')}
    ${ell(52, 131, 4.6, 11)}</g>`;
  const back = `<g transform="translate(120 0)">${base}
    <path d="M60 20 L70 28.5 L60 38 L50 28.5 Z" ${f('nacken')}/>
    ${ell(40, 33, 6.5, 6.2, 'schulter_hinten')}
    <path d="M50 30.5 L60 39.5 L70 30.5 L72 43 L60 49 L48 43 Z" ${f('oberer_ruecken')}/>
    ${mirror('M46 41 L57 50 L56 70 Q49 64 44.5 50 Z', 'lat')}
    <path d="M57.5 52 H62.5 L64 77 H56 Z" ${f('unterer_ruecken')}/>
    ${ell(33.5, 50, 4.8, 10, 'trizeps', 10)}
    ${ell(54, 86, 7, 6.5, 'gesaess')}
    ${ell(53, 107, 7, 13, 'beinbeuger')}
    ${ell(52, 131, 5, 11, 'waden')}</g>`;
  return `<svg class="bodyfig" viewBox="0 0 240 158" role="img" aria-label="Erholung der Muskeln, vorne und hinten">${front}${back}
    <text x="60" y="155" text-anchor="middle">vorne</text><text x="180" y="155" text-anchor="middle">hinten</text></svg>`;
}

function recoveryCard(empty = false) {
  if (empty) return `<div class="card recovery">
    ${bodyFigure(recoveryByMuscle())}
    <p class="small muted" style="margin:0">Alle Muskeln sind frisch. Nach deinem ersten Training siehst du hier, welche Muskeln sich noch erholen.</p>
    <p class="tiny-hint" style="margin:0">Muskel antippen für passende Übungen.</p>
  </div>`;
  const rec = recoveryByMuscle();
  const trained = Object.keys(MUSCLES).filter(m => rec[m].since).sort((a, b) => rec[a].pct - rec[b].pct);
  const tired = trained.filter(m => rec[m].pct < 100);
  return `<div class="card recovery">
    ${bodyFigure(rec)}
    ${tired.length ? `<div class="rec-list">${tired.map(m => `<button class="rec-row" data-mus="${m}"><span class="rdot" style="background:${recColor(rec[m].pct)}"></span><span>${MUSCLES[m].label}</span><span class="muted small">${agoText(rec[m].since)}</span><b>${rec[m].pct} %</b></button>`).join('')}</div>
      <p class="small muted" style="margin:0">Alle anderen Muskeln sind erholt.</p>`
      : '<p class="small muted" style="margin:0">Alle Muskeln sind erholt – freie Wahl.</p>'}
    <p class="tiny-hint" style="margin:0">Muskel antippen für passende Übungen. Richtwert aus Zeit seit dem Training und Belastung – hör auch auf deinen Körper.</p>
  </div>`;
}
// Erklärung der Berechnung (Info-Symbol im Abschnitt „Erholung“ auf Home)
function recoveryInfoSheet() {
  const byH = {};
  for (const m of Object.values(MUSCLES)) (byH[m.h] ||= []).push(m.label);
  const hRows = Object.keys(byH).sort((a, b) => a - b).map(h => `<tr><td><b>${h} h</b></td><td>${esc(byH[h].join(', '))}</td></tr>`).join('');
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:10px"><h2 class="h-display h-lg" style="margin:0">So wird die Erholung berechnet</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="small muted" style="margin:0 0 14px">Ein Richtwert aus Zeit und Belastung – kein exakter Messwert.</p>
    <div class="info-steps">
      <div><span class="info-no">1</span><div><b>Welche Muskeln arbeiten</b><p>Jede Übung ist Muskeln zugeordnet: Hauptmuskeln zählen voll, Muskeln, die nur mithelfen, halb.</p></div></div>
      <div><span class="info-no">2</span><div><b>Belastung</b><p>Pro Muskel: abgehakte Arbeitssätze × Gewichtung. Aufwärmsätze zählen nicht. Draußen zählt jede angefangene 20 Minuten wie ein Satz.</p></div></div>
      <div><span class="info-no">3</span><div><b>Grund-Erholungszeit</b><p>Große Muskeln brauchen länger als kleine:</p>
        <table class="info-table">${hRows}</table></div></div>
      <div><span class="info-no">4</span><div><b>Anpassung an die Belastung</b><p>Wenig Sätze verkürzen die Zeit, viele verlängern sie:</p>
        <table class="info-table"><tr><td>1–2 Sätze</td><td>× 0,6</td></tr><tr><td>3–4 Sätze</td><td>× 0,85</td></tr><tr><td>5–6 Sätze</td><td>× 1,0</td></tr><tr><td>7–9 Sätze</td><td>× 1,2</td></tr><tr><td>ab 10 Sätzen</td><td>× 1,35</td></tr></table></div></div>
      <div><span class="info-no">5</span><div><b>Prozent erholt</b><p>Stunden seit dem Training ÷ angepasste Erholungszeit. Es zählen die Trainings der letzten 7 Tage, jeweils das, von dem sich der Muskel am wenigsten erholt hat.</p></div></div>
    </div>
    <div class="info-box" style="margin-top:14px"><b>Beispiel:</b> 4 Sätze Bankdrücken → Brust 48 h × 0,85 ≈ 41 h, nach einem Tag also rund 60 % erholt. Der Trizeps hilft nur mit (2 Sätze) → 36 h × 0,6 ≈ 22 h, am nächsten Tag wieder frisch.</div>
    <p class="eyebrow section">Farben</p>
    <div class="info-legend"><span><i class="rdot" style="background:var(--ok)"></i>ab 90 % erholt</span><span><i class="rdot" style="background:var(--warn)"></i>50–89 %</span><span><i class="rdot" style="background:var(--hot)"></i>unter 50 %</span></div>
    <p class="tiny-hint" style="margin-top:14px">Nicht berücksichtigt werden Gewicht, Wiederholungen, Anstrengung, Schlaf und Muskelkater. Hör deshalb auch auf deinen Körper.</p>`);
}
function bindRecovery(root = document) {
  $$('.bodyfig .mus, [data-mus]', root).forEach(el => el.addEventListener('click', () => muscleSheet(el.dataset.m || el.dataset.mus)));
}

// Details zu einem Muskel: Erholung und passende Übungen
function muscleSheet(m) {
  const rec = recoveryByMuscle()[m];
  const active = db.activeSession();
  const list = allExercises().map(e => ({ e, w: musclesOf(e)[m] || 0 })).filter(x => x.w > 0).sort((a, b) => b.w - a.w || a.e.name.localeCompare(b.e.name));
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between"><p class="eyebrow" style="margin:0">${GROUPS[MUSCLES[m].group].label}</p><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <h2 class="h-display h-xl" style="margin:4px 0 12px">${MUSCLES[m].label}</h2>
    <div class="info-box row" style="gap:10px"><span class="rdot" style="background:${recColor(rec.pct)};width:12px;height:12px;margin:0"></span>
      <div><b>${rec.since ? `${rec.pct} % erholt` : 'Erholt'}</b><div class="small muted">${rec.since ? `Zuletzt belastet ${agoText(rec.since)}` : 'Nicht in den letzten 7 Tagen trainiert'}</div></div></div>
    <div class="section"><p class="eyebrow">Passende Übungen</p>
      ${list.length ? list.map(({ e, w }) => {
        const cur = currentLabel(e);
        const inSession = active?.entries.some(x => x.exId === e.id);
        return `<button class="tpl-item" data-ex="${e.id}" style="width:100%;text-align:left">${img(e)}<div><div style="font-weight:600">${esc(e.name)}</div><div class="small muted">${w >= 1 ? 'Hauptmuskel' : 'hilft mit'}${cur ? ` · ${esc(cur.main)}` : ''}</div></div><span class="small ${active && !inSession ? 'lime' : 'muted'}">${active ? (inSession ? 'im Training' : '+ dazu') : '›'}</span></button>`;
      }).join('') : '<p class="muted small">Keine Übung im Katalog trainiert diesen Muskel.</p>'}
    </div>`, body => {
    $$('[data-ex]', body).forEach(b => b.onclick = () => {
      const id = b.dataset.ex;
      if (active && !active.entries.some(x => x.exId === id)) { active.entries.push(newEntry(id)); db.saveSession(active); closeSheet(); go('training'); }
      else exerciseSheet(id);
    });
  });
}

// ---------- Training ----------
function newEntry(exId) {
  const e = ex(exId);
  const { goal, level } = goalOf();
  const rec = recommend(e, db.historyFor(exId), goal, level);
  if (e.type === 'cardio') return { exId, sets: [{ min: rec.minutes, lvl: rec.level ?? '', done: false }] };
  const n = rec.sets || exerciseTargets(e, goal, level).sets;
  return { exId, sets: Array.from({ length: n }, () => ({ w: e.bwOnly ? 0 : rec.weight ?? '', r: rec.reps ?? '', done: false })) };
}

function startSession(tplKey) {
  if (db.activeSession()) { go('training'); return; }
  const plan = db.plan();
  const tpl = tplKey && plan?.templates[tplKey];
  const s = { id: db.uid(), date: new Date().toISOString(), templateId: tpl ? tplKey : null, entries: tpl ? tpl.items.map(i => newEntry(i.exId)) : [], finished: false };
  db.saveSession(s);
  go('training');
}

function renderTraining() {
  const s = db.activeSession();
  if (!s) { go('home'); return; }
  const plan = db.plan();
  const { goal, level } = goalOf();
  const title = sessionName(s);
  const total = s.entries.reduce((a, e) => a + e.sets.length, 0);
  const done = s.entries.reduce((a, e) => a + e.sets.filter(x => x.done).length, 0);
  const scroll = window.scrollY;

  view.innerHTML = `
    <div class="session-head">
      <div class="row between">
        <button class="icon-btn" id="back" aria-label="Zurück">${ICON.back}</button>
        <div style="text-align:center"><div class="h-display h-md">${esc(title)}</div><div class="timer-big" id="elapsed">00:00</div></div>
        <button class="btn btn-sm btn-lime" id="finish">Fertig</button>
      </div>
      <div class="row between" style="margin-top:10px">
        <div class="progress" style="flex:1;margin:0"><i id="prog" style="width:${total ? done / total * 100 : 0}%"></i></div>
        <button class="timer-toggle ${prefs.restTimer ? 'on' : ''}" id="ttoggle" aria-pressed="${prefs.restTimer}">${ICON.clock} Pausen-Timer ${prefs.restTimer ? 'an' : 'aus'}</button>
      </div>
    </div>
    ${formBanner(s)}
    ${s.entries.length ? '' : `<div class="hero hero-rest" style="min-height:0;margin-bottom:12px"><span class="tag">Freies Training</span><h2 class="h-display h-xl" style="margin:12px 0 8px">Welches Gerät<br>ist frei?</h2><p class="muted" style="margin:0">Wähl die erste Übung. Weitere kommen dazu, wann immer du willst.</p></div>`}
    <div class="stack" id="blocks">${s.entries.map((e, i) => entryHtml(e, i, s, goal, level)).join('')}</div>
    <div class="section stack">
      <button class="btn ${s.templateId ? 'btn-ghost' : 'btn-lime'} btn-block" id="addex">${ICON.plus} ${s.entries.length ? 'Nächste Übung' : 'Übung wählen'}</button>
      <button class="btn btn-block btn-danger" id="discard" style="background:transparent">Training verwerfen</button>
    </div>`;
  window.scrollTo(0, scroll);

  const t0 = new Date(s.date).getTime();
  const tick = () => { const m = Math.floor((Date.now() - t0) / 1000); const el = $('#elapsed'); if (el) el.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  tick(); timers.push(setInterval(tick, 1000));
  if (prefs.restTimer && s.rest && !s.rest.end) showRest(s); else { stopRest(); syncLockAudio(s); }

  $('#back').onclick = () => go('home');
  $('#ttoggle').onclick = () => {
    prefs.restTimer = !prefs.restTimer; savePrefs();
    if (!prefs.restTimer) { delete s.rest; db.saveSession(s); }
    renderTraining();
  };
  $('#addex').onclick = () => exercisePicker(ids => {
    ids.forEach(id => { const en = newEntry(id); if (s.lighter) lightenEntry(en); s.entries.push(en); }); db.saveSession(s); renderTraining();
    requestAnimationFrame(() => $$('.ex-block').pop()?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, s.entries.map(e => e.exId), 'Hinzufügen', true);
  $('#discard').onclick = () => { if (confirm('Training wirklich verwerfen? Die Einträge dieser Einheit werden gelöscht.')) { db.deleteSession(s.id); stopRest(); stopLockAudio(); go('home'); } };
  $('#finish').onclick = () => finishSession(s);
  $('#lighter')?.addEventListener('click', () => { s.entries.forEach(lightenEntry); s.lighter = true; db.saveSession(s); toast('Gewichte um ca. 10 % reduziert'); renderTraining(); });

  const blocks = $('#blocks');
  blocks.oninput = e => {
    const inp = e.target.closest('input[data-f]'); if (!inp) return;
    const { ei, si, f } = inp.dataset;
    const old = s.entries[ei].sets[si][f];
    s.entries[ei].sets[si][f] = inp.value === '' ? '' : Number(inp.value.replace(',', '.'));
    carryValue(ei, si, old, f);
    db.saveSession(s);
  };
  // iPhone: Nach dem Tippen bleibt ein „Rückgängig“-Speicher am Eingabefeld hängen. Schüttelt man das
  // Handy (passiert beim Training ständig), fragt iOS „Eingabe widerrufen?“. Ein frisches Feld hat
  // keinen Verlauf – darum das Feld nach der Eingabe durch eine Kopie ersetzen.
  blocks.addEventListener('change', e => {
    const inp = e.target.closest('input[data-f]'); if (!inp) return;
    const fresh = inp.cloneNode(); fresh.value = inp.value; inp.replaceWith(fresh);
  });
  // Gewicht, Wiederholungen und Haltezeit gelten auch für die folgenden, noch offenen Arbeitssätze mit demselben bisherigen Wert
  const carryValue = (ei, si, old, f) => {
    const sets = s.entries[ei].sets; const cur = sets[si];
    if (cur.warm || cur[f] === '' || cur[f] == null) return;
    for (let j = Number(si) + 1; j < sets.length; j++) {
      const x = sets[j];
      if (x.done || x.warm || String(x[f] ?? '') !== String(old ?? '')) continue;
      x[f] = cur[f];
      const el = $(`input[data-ei="${ei}"][data-si="${j}"][data-f="${f}"]`); if (el) el.value = x[f];
    }
  };
  blocks.onclick = e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    if (document.activeElement?.matches('input')) document.activeElement.blur();
    const { a, ei, si, f } = b.dataset;
    const entry = s.entries[ei]; const exObj = ex(entry.exId);
    if (a === 'inc' || a === 'dec') {
      const set = entry.sets[si];
      const step = f === 'w' ? (exObj.step || 2.5) : exObj.hold ? 5 : 1;
      const cur = Number(set[f]) || 0; const old = set[f];
      set[f] = Math.max(0, Math.round((cur + (a === 'inc' ? step : -step)) * 100) / 100);
      $(`input[data-ei="${ei}"][data-si="${si}"][data-f="${f}"]`).value = set[f];
      carryValue(ei, si, old, f);
      db.saveSession(s);
    } else if (a === 'done') {
      const set = entry.sets[si];
      set.done = !set.done;
      if (set.done) {
        set.at = new Date().toISOString();
        // Pause vor diesem Satz erfassen (seit dem letzten abgehakten Satz)
        if (prefs.restTimer && s.rest) {
          const sec = Math.round(((s.rest.end || Date.now()) - s.rest.at) / 1000);
          if (sec > 0 && sec < 15 * 60) set.rest = sec;
        }
        delete s.rest;
        if (prefs.restTimer && exObj.type !== 'cardio') s.rest = { at: Date.now(), target: restFor(exObj, goal, level), exId: entry.exId };
      } else { delete set.rest; delete set.at; }
      db.saveSession(s);
      if (set.rest || !set.done) { renderTraining(); return; }
      b.classList.toggle('on', set.done);
      b.closest('.set-row').classList.toggle('done', set.done);
      const blk = b.closest('.ex-block'); blk.classList.toggle('complete', entry.sets.every(x => x.done));
      const d = s.entries.reduce((x, en) => x + en.sets.filter(y => y.done).length, 0);
      $('#prog').style.width = `${d / s.entries.reduce((x, en) => x + en.sets.length, 0) * 100}%`;
      if (s.rest) showRest(s); else { stopRest(); syncLockAudio(s); }
    } else if (a === 'addset') {
      const last = entry.sets[entry.sets.length - 1] || {};
      entry.sets.push(exObj.type === 'cardio' ? { min: last.min ?? '', lvl: last.lvl ?? '', done: false } : { w: last.w ?? '', r: last.r ?? '', done: false });
      db.saveSession(s); renderTraining();
    } else if (a === 'delset') {
      entry.sets.pop(); if (!entry.sets.length) s.entries.splice(ei, 1);
      db.saveSession(s); renderTraining();
    } else if (a === 'warm') {
      const set = entry.sets[si]; set.warm = !set.warm;
      // Aufwärmen mit etwa der Hälfte des Arbeitsgewichts vorschlagen
      const step = exObj.step || 2.5;
      if (set.warm && !set.done && Number(set.w) > 0) set.w = Math.max(0, Math.round(Number(set.w) * 0.5 / step) * step);
      if (!set.warm && !set.done) { const ref = entry.sets.find(x => !x.warm && x !== set && Number(x.w) > 0); if (ref) set.w = ref.w; }
      if (set.warm && !prefs.warmHintSeen) { prefs.warmHintSeen = true; savePrefs(); }
      db.saveSession(s); renderTraining();
    } else if (a === 'note') {
      noteSheet(entry.exId, renderTraining);
    } else if (a === 'addwarm') {
      // Aufwärmsatz vorne einfügen (nach bereits vorhandenen Aufwärmsätzen) mit ca. 50 % Gewicht
      const step = exObj.step || 2.5;
      const ref = entry.sets.find(x => !x.warm && Number(x.w) > 0);
      const pos = entry.sets.findIndex(x => !x.warm);
      entry.sets.splice(pos < 0 ? entry.sets.length : pos, 0, { w: ref ? Math.max(0, Math.round(Number(ref.w) * 0.5 / step) * step) : '', r: 10, done: false, warm: true });
      if (!prefs.warmHintSeen) { prefs.warmHintSeen = true; savePrefs(); }
      db.saveSession(s); renderTraining();
    } else if (a === 'more') {
      exMenuSheet(s, Number(ei));
    } else if (a === 'plateau') {
      plateauSheet(s, Number(ei));
    } else if (a === 'info') {
      exerciseSheet(entry.exId);
    } else if (a === 'rest') {
      restSheet(entry.exId, s);
    }
  };
}

// Pausenzeit fest einstellen – bleibt, bis man sie wieder ändert (kurze Pausen zwischendurch ändern nichts)
function restSheet(exId, s = null) {
  const e = exId ? ex(exId) : null;
  const { goal, level } = goalOf();
  const cfg = restCfg();
  let scope = e && cfg.ex?.[exId] ? 'ex' : 'all';
  const auto = e ? exerciseTargets(e, goal, level).rest : null;
  const OPTS = [30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
  const cur = () => scope === 'ex' ? cfg.ex?.[exId] : cfg.all;
  const draw = body => {
    $$('[data-scope]', body).forEach(b => b.classList.toggle('on', b.dataset.scope === scope));
    $$('[data-rs]', body).forEach(b => b.classList.toggle('on', Number(b.dataset.rs) === (cur() || 0)));
    $('#rsauto', body).textContent = scope === 'ex' ? 'Wie bei allen Übungen' : `Automatisch${auto ? ` (${fmtSec(auto)} min bei dieser Übung)` : ' (je nach Übung und Ziel)'}`;
  };
  openSheet(`<div class="sheet-grip"></div>
    <p class="eyebrow">Pausen-Timer</p><h2 class="h-display h-lg" style="margin-bottom:8px">Pausenzeit</h2>
    <p class="small muted" style="margin:0 0 14px">Die gewählte Zeit bleibt, bis du sie hier änderst – auch wenn du zwischendurch mal kürzer oder länger pausierst.</p>
    ${e ? `<div class="seg" style="margin-bottom:12px"><button data-scope="all">Alle Übungen</button><button data-scope="ex">Nur ${esc(e.name)}</button></div>` : ''}
    <div class="rest-grid">${OPTS.map(v => `<button class="chip" data-rs="${v}">${fmtSec(v)}</button>`).join('')}</div>
    <button class="btn btn-ghost btn-block" data-rs="0" id="rsauto" style="margin-top:10px"></button>
    <button class="toggle-row section" id="rslock" aria-pressed="${!!prefs.lockTimer}"><span><b>Auf dem Sperrbildschirm</b><span class="small muted" style="display:block">Restzeit wie ein Musiktitel auf dem Sperrbildschirm, Signalton am Ende – auch bei gesperrtem Handy. Unterbricht dabei Musik aus anderen Apps.</span></span><span class="switch ${prefs.lockTimer ? 'on' : ''}"></span></button>`, body => {
    draw(body);
    $('#rslock', body).onclick = e => {
      prefs.lockTimer = !prefs.lockTimer; savePrefs();
      e.currentTarget.setAttribute('aria-pressed', prefs.lockTimer); $('.switch', e.currentTarget).classList.toggle('on', prefs.lockTimer);
      if (s) syncLockAudio(s);
      toast(prefs.lockTimer ? 'Ab der nächsten Pause auf dem Sperrbildschirm' : 'Sperrbildschirm-Anzeige aus');
    };
    $$('[data-scope]', body).forEach(b => b.onclick = () => { scope = b.dataset.scope; draw(body); });
    $$('[data-rs]', body).forEach(b => b.onclick = () => {
      const v = Number(b.dataset.rs) || null;
      const next = { ...cfg, ex: { ...(cfg.ex || {}) } };
      if (scope === 'ex') { if (v) next.ex[exId] = v; else delete next.ex[exId]; } else next.all = v;
      db.setSetting('rest', next); Object.assign(cfg, next);
      // laufende Pause sofort anpassen
      if (s?.rest && !s.rest.end) { const ro = ex(s.rest.exId); if (ro) { s.rest.target = restFor(ro, goal, level); db.saveSession(s); } }
      closeSheet();
      toast(v ? `Pause: ${fmtSec(v)} min${scope === 'ex' ? ` für ${e.name}` : ''}` : 'Pause wieder automatisch');
      if (route.last === 'training') renderTraining();
    });
  });
}

function entryHtml(e, i, s, goal, level) {
  const exObj = ex(e.exId);
  if (!exObj) return '';
  const hist = db.historyFor(e.exId, s.id);
  const rec = recommend(exObj, hist, goal, level);
  const last = hist[0];
  const cardio = exObj.type === 'cardio';
  const badge = { up: 'Steigern', hold: 'Halten', down: 'Anpassen', start: 'Neu', comeback: 'Wieder rein' }[rec.kind];
  const lastTxt = last ? `Letztes Mal <b>${fmtDate(last.date)}</b>: <b>${esc(setsSummary(last.sets, exObj))}</b>` : 'Noch keine Werte';
  const restSec = cardio ? 0 : restFor(exObj, goal, level);
  const targetTxt = cardio ? '' : `<div class="small muted" style="margin-top:4px">Ziel: ${rec.sets || ''} × ${rec.repMin}–${rec.repMax} ${exObj.hold ? 's halten' : 'Wdh'}${exObj.bwOnly ? ' · Eigengewicht' : ''} · <button class="rest-link" data-a="rest" data-ei="${i}">${fmtSec(restSec)} min Pause ✎</button></div>`;
  const f1 = cardio ? 'min' : 'w', f2 = cardio ? 'lvl' : 'r';
  const l1 = cardio ? 'Minuten' : exObj.bwOnly ? 'Last' : exObj.hold ? 'Zusatz kg' : 'Gewicht kg', l2 = cardio ? 'Stufe' : exObj.hold ? 'Sekunden' : 'Wdh';
  const note = db.note(e.exId);
  const pl = cardio ? null : plateau(exObj, hist);
  const showPl = pl && !['start', 'comeback', 'up'].includes(rec.kind) && !e.light && (prefs.plateauSeen || {})[e.exId] !== hist[0]?.date;
  let workNo = 0;
  return `<div class="ex-block ${e.sets.length && e.sets.every(x => x.done) ? 'complete' : ''}">
    <button class="ex-more" data-a="more" data-ei="${i}" aria-label="Optionen für ${esc(exObj.name)}">⋯</button>
    <div class="ex-top">
      <button class="ex-thumb" data-a="info" data-ei="${i}" aria-label="Details zu ${esc(exObj.name)}">${img(exObj)}</button>
      <div><h3 class="ex-title">${esc(exObj.name)}</h3><div class="last-time">${lastTxt}</div>${targetTxt}<button class="note-line ${note ? 'has' : ''}" data-a="note" data-ei="${i}">${ICON.edit} ${note ? esc(note) : 'Notiz hinzufügen'}</button></div>
    </div>
    <div class="coach ${rec.kind}"><span class="badge">${badge}</span><span>${esc(rec.text)}</span></div>
    ${showPl ? `<button class="plateau" data-a="plateau" data-ei="${i}"><span><b>Stillstand seit ${pl.sessions} Einheiten</b><span class="small" style="display:block">Kein neuer Bestwert seit ${pl.days} Tagen – Lösungen ansehen</span></span><span>›</span></button>` : ''}
    ${e.light ? '<p class="tiny-hint" style="margin:6px 0 0">Heute bewusst leichter – bremst die Steigerung nicht.</p>' : ''}
    <div class="sets">
      <div class="set-head"><span>#</span><span style="text-align:center">${l1}</span><span style="text-align:center">${l2}</span><span></span></div>
      ${e.sets.map((st, si) => `${st.rest ? `<div class="rest-note">${ICON.clock} ${fmtSec(st.rest)} min Pause</div>` : ''}<div class="set-row ${st.done ? 'done' : ''}">
        ${cardio ? `<span class="set-no">${si + 1}</span>` : `<button class="set-no ${st.warm ? 'warm' : ''}" data-a="warm" data-ei="${i}" data-si="${si}" aria-label="Satz ${si + 1}: als Aufwärmsatz markieren" aria-pressed="${!!st.warm}">${st.warm ? 'A' : ++workNo}</button>`}
        ${exObj.bwOnly ? '<span class="bw-cell">Eigen­gewicht</span>' : stepper(i, si, f1, st[f1])}
        ${stepper(i, si, f2, st[f2])}
        <button class="check ${st.done ? 'on' : ''}" data-a="done" data-ei="${i}" data-si="${si}" aria-label="Satz ${si + 1} erledigt">${ICON.check}</button>
      </div>`).join('')}
      <div class="set-actions">
        <button class="btn btn-sm" data-a="addset" data-ei="${i}">${ICON.plus} Satz</button>
        ${cardio ? '' : `<button class="btn btn-sm btn-ghost" data-a="addwarm" data-ei="${i}">${ICON.plus} Aufwärmen</button>`}
        <button class="btn btn-sm btn-ghost" data-a="delset" data-ei="${i}">− Satz</button>
      </div>
      ${cardio || e.sets.some(x => x.warm) || prefs.warmHintSeen ? '' : '<p class="tiny-hint">Tipp: „+ Aufwärmen“ setzt einen leichten Satz an den Anfang. Aufwärmsätze zählen nicht in Statistik und Steigerung.</p>'}
    </div>
  </div>`;
}

function stepper(ei, si, f, v) {
  const mode = f === 'w' ? 'decimal' : 'numeric';
  return `<div class="stepper">
    <button data-a="dec" data-ei="${ei}" data-si="${si}" data-f="${f}" aria-label="weniger">−</button>
    <input inputmode="${mode}" data-ei="${ei}" data-si="${si}" data-f="${f}" value="${v ?? ''}" placeholder="–" aria-label="${f}">
    <button data-a="inc" data-ei="${ei}" data-si="${si}" data-f="${f}" aria-label="mehr">+</button>
  </div>`;
}

// Pausen-Timer: zählt hoch und zeigt die Zielpause. Die tatsächliche Pause wird
// beim nächsten abgehakten Satz gespeichert (oder beim Tippen auf „Pause beenden“).
let restTimer = null;
function showRest(s) {
  stopRest();
  const el = document.createElement('div');
  el.className = 'rest-timer'; el.id = 'rest';
  el.innerHTML = `<div><button class="small rest-target" id="rtarget" style="font-weight:700">Pause · Ziel ${fmtSec(s.rest.target)} min ✎</button><div class="t" id="rt"></div></div><div class="bar"><i id="rb"></i></div><button id="rend">Pause beenden</button>`;
  document.body.appendChild(el);
  let buzzed = Date.now() - s.rest.at >= s.rest.target * 1000;
  const upd = () => {
    const sec = (Date.now() - s.rest.at) / 1000;
    $('#rt').textContent = `${fmtSec(sec)} min`;
    $('#rb').style.width = `${Math.min(100, sec / s.rest.target * 100)}%`;
    el.classList.toggle('over', sec >= s.rest.target);
    if (!buzzed && sec >= s.rest.target) { buzzed = true; navigator.vibrate?.([200, 100, 200]); toast('Pause geschafft – nächster Satz'); }
  };
  $('#rend', el).onclick = () => { s.rest.end = Date.now(); db.saveSession(s); stopRest(); syncLockAudio(s); toast(`Pause: ${fmtSec((s.rest.end - s.rest.at) / 1000)} min`); };
  $('#rtarget', el).onclick = () => restSheet(s.rest.exId, s);
  upd(); restTimer = setInterval(upd, 250);
  syncLockAudio(s);
}
function stopRest() { clearInterval(restTimer); $('#rest')?.remove(); }

// ---------- Pausen-Timer auf dem Sperrbildschirm ----------
// Web-Apps dürfen auf dem iPhone keine eigene Sperrbildschirm-Anzeige setzen. Was geht: eine stille
// Tonspur in Länge der Pause abspielen. Sie erscheint wie Musik auf dem Sperrbildschirm (mit
// Restzeit-Balken) und endet mit einem Signalton – auch wenn das Handy gesperrt ist.
let lockAudio = null;
function restWav(sec) {
  const rate = 8000, tail = 1.6, n = Math.round((sec + tail) * rate);
  const buf = new ArrayBuffer(44 + n), v = new DataView(buf);
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, 'data'); v.setUint32(40, n, true);
  const pcm = new Uint8Array(buf, 44); pcm.fill(128);
  const start = Math.round(sec * rate);
  for (let i = start; i < n; i++) { const t = (i - start) / rate; if (t % 0.5 < 0.28) pcm[i] = 128 + Math.round(72 * Math.sin(2 * Math.PI * 880 * t)); }
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
function stopLockAudio() {
  if (!lockAudio) return;
  lockAudio.a.pause(); URL.revokeObjectURL(lockAudio.url); lockAudio = null;
  if ('mediaSession' in navigator) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }
}
function syncLockAudio(s) {
  const want = prefs.lockTimer && prefs.restTimer && s?.rest && !s.rest.end;
  const key = want ? `${s.rest.at}:${s.rest.target}` : null;
  if (lockAudio?.key === key) return;
  stopLockAudio();
  if (!want) return;
  const remain = s.rest.target - (Date.now() - s.rest.at) / 1000;
  if (remain < 3) return;
  const url = restWav(remain), a = new Audio(url);
  a.setAttribute('playsinline', '');
  lockAudio = { key, a, url };
  a.onended = () => { if (lockAudio?.a === a) stopLockAudio(); };
  a.play().catch(() => { if (lockAudio?.a === a) stopLockAudio(); });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: `Pause · ${fmtSec(s.rest.target)} min`, artist: ex(s.rest.exId)?.name || 'Obelix', album: 'Obelix Pausen-Timer', artwork: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] });
      navigator.mediaSession.setActionHandler('pause', () => stopLockAudio());
      navigator.mediaSession.setActionHandler('stop', () => stopLockAudio());
    } catch { /* ältere Browser */ }
  }
}

function finishSession(s) {
  const done = s.entries.reduce((a, e) => a + e.sets.filter(x => x.done).length, 0);
  if (!done) { toast('Hake mindestens einen Satz ab'); return; }
  s.entries = s.entries.filter(e => e.sets.some(x => x.done));
  s.finished = true; s.end = new Date().toISOString();
  db.saveSession(s);
  stopRest(); stopLockAudio();
  const vol = s.entries.reduce((a, e) => a + e.sets.filter(isWork).reduce((b, x) => b + (x.w || 0) * (x.r || 0), 0), 0);
  const mins = Math.round((new Date(s.end) - new Date(s.date)) / 60000);
  const prs = s.entries.filter(e => {
    const prev = db.historyFor(e.exId, s.id);
    const w = Math.max(0, ...e.sets.filter(isWork).map(x => x.w || 0));
    return w > 0 && prev.length && w > Math.max(...prev.flatMap(h => h.sets.map(x => x.w || 0)));
  });
  route.after = () => openSheet(`<div class="sheet-grip"></div>
    <span class="tag">Geschafft</span>
    <h2 class="h-display h-xl" style="margin:12px 0 16px">Starke<br>Einheit.</h2>
    <div class="stats"><div class="stat"><div class="v">${mins}</div><div class="l">Minuten</div></div><div class="stat"><div class="v">${s.entries.reduce((a, e) => a + e.sets.filter(isWork).length, 0)}</div><div class="l">Sätze</div></div><div class="stat"><div class="v">${(vol / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} t</div><div class="l">Bewegt</div></div></div>
    ${prs.length ? `<div class="section"><p class="eyebrow">Neue Bestwerte</p>${prs.map(e => `<div class="pr-row">${img(ex(e.exId))}<div style="font-weight:600">${esc(ex(e.exId).name)}</div><div class="num lime" style="font-size:22px">${fmtKg(Math.max(0, ...e.sets.filter(isWork).map(x => x.w || 0)))} kg</div></div>`).join('')}</div>` : ''}
    <button class="btn btn-lime btn-block section" data-close>Schließen</button>`);
  go('home');
}

// ---------- Übungen ----------
let exFilter = 'alle', exQuery = '';
function renderUebungen() {
  setPlanTab('uebungen');
  view.innerHTML = `
    ${topBar('Übungen', `${allExercises().length} im Katalog`)}
    ${planSeg('uebungen')}
    <div class="search-wrap">${ICON.search}<input class="search" id="q" placeholder="Beinpresse" value="${esc(exQuery)}" autocomplete="off" aria-label="Übung suchen"></div>
    <div class="chips" id="chips">
      <button class="chip ${exFilter === 'alle' ? 'on' : ''}" data-g="alle">Alle</button>
      <button class="chip ${exFilter === 'fav' ? 'on' : ''}" data-g="fav">★ Favoriten</button>
      ${Object.entries(GROUPS).map(([k, g]) => `<button class="chip ${exFilter === k ? 'on' : ''}" data-g="${k}"><span class="dot" style="background:${g.color}"></span>${g.label}</button>`).join('')}
    </div>
    <div class="grid2 section" id="exgrid" style="margin-top:14px"></div>`;
  bindTop(); bindPlanSeg();
  const draw = () => {
    const q = exQuery.toLowerCase();
    const favs = favExIds();
    const list = allExercises().filter(e => (exFilter === 'alle' || (exFilter === 'fav' ? favs.includes(e.id) : e.group === exFilter)) && e.name.toLowerCase().includes(q))
      .sort((a, b) => favs.includes(b.id) - favs.includes(a.id));
    if (!$('#exgrid')) return;
    $('#exgrid').innerHTML = (exFilter === 'fav' && !list.length ? '<p class="muted small" style="grid-column:1/-1">Noch keine Favoriten. Tippe auf den Stern bei einer Übung – sie steht dann hier und in der Übungsauswahl ganz oben.</p>' : '') + list.map(e => {
      const cur = currentLabel(e);
      const g = GROUPS[e.group];
      const fav = favs.includes(e.id);
      return `<div class="ex-card-wrap"><button class="ex-card" data-id="${e.id}">${img(e)}<span class="grp" style="background:${g.color}">${g.label}</span>${cur ? `<span class="cur">${esc(cur.main)}</span>` : ''}<div class="meta"><div class="name">${esc(e.name)}</div>${cur ? `<div class="last">${esc(cur.sub)}</div>` : ''}</div></button><button class="card-star ${fav ? 'on' : ''}" data-fav="${e.id}" aria-label="${esc(e.name)} als Favorit" aria-pressed="${fav}">${ICON.star}</button></div>`;
    }).join('') + `<button class="ex-card add" id="addcustom"><div style="text-align:center">${ICON.plus}<div class="small" style="margin-top:6px">Eigene Übung</div></div></button>`;
    $$('#exgrid [data-id]').forEach(b => b.onclick = () => exerciseSheet(b.dataset.id));
    $$('#exgrid [data-fav]').forEach(b => b.onclick = () => { toggleFavEx(b.dataset.fav); draw(); });
    $('#addcustom').onclick = () => customExerciseSheet();
  };
  renderUebungen.draw = draw;
  $('#q').oninput = e => { exQuery = e.target.value; draw(); };
  $$('#chips button').forEach(b => b.onclick = () => { exFilter = b.dataset.g; $$('#chips button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  draw();
}

function exerciseSheet(id) {
  const e = ex(id);
  const hist = db.historyFor(id);
  const { goal, level } = goalOf();
  const t = exerciseTargets(e, goal, level);
  const best = e.type === 'cardio' ? null : Math.max(0, ...hist.flatMap(h => h.sets.map(s => s.w || 0)));
  const active = db.activeSession();
  openSheet(`
    <div class="sheet-hero">${img(e)}<button class="icon-btn fav-btn ${isFavEx(id) ? 'on' : ''}" id="efav" aria-label="Favorit" aria-pressed="${isFavEx(id)}">${ICON.star}</button><button class="icon-btn close" data-close aria-label="Schließen">${ICON.x}</button></div>
    <span class="tag" style="background:${GROUPS[e.group].color}">${GROUPS[e.group].label}${e.equip ? ` · ${esc(e.equip)}` : ''}</span>
    <h2 class="h-display h-xl" style="margin:10px 0 14px">${esc(e.name)}</h2>
    ${(() => { const ms = Object.entries(musclesOf(e)).sort((a, b) => b[1] - a[1]); const r = recoveryByMuscle(); return ms.length ? `<div class="mus-chips">${ms.map(([m, w]) => `<button class="mus-chip ${w >= 1 ? 'main' : ''}" data-mus="${m}"><span class="rdot" style="background:${recColor(r[m].pct)}"></span>${MUSCLES[m].label}</button>`).join('')}</div>` : ''; })()}
    <button class="note-line ${db.note(id) ? 'has' : ''}" id="enote" style="margin:0 0 12px">${ICON.edit} ${db.note(id) ? esc(db.note(id)) : 'Notiz hinzufügen'}</button>
    <div class="kv">
      ${e.type === 'cardio'
        ? `<div><b>${t.minutes}</b><span>Minuten</span></div><div><b>${hist.length}</b><span>Einheiten</span></div><div><b>${hist[0] ? fmtDate(hist[0].date) : '–'}</b><span>Zuletzt</span></div>`
        : e.hold
        ? `<div><b>${t.sets}</b><span>Sätze</span></div><div><b>${t.repMin}–${t.repMax}</b><span>Sekunden</span></div><div><b>${(() => { const b = Math.max(0, ...hist.flatMap(h => h.sets.map(s => s.r || 0))); return b ? `${b} s` : '–'; })()}</b><span>Bestzeit</span></div>`
        : `<div><b>${t.sets}</b><span>Sätze</span></div><div><b>${t.repMin}–${t.repMax}</b><span>Wdh</span></div><div><b>${best ? fmtKg(best) : '–'}</b><span>Bestwert kg</span></div>`}
    </div>
    ${e.type !== 'cardio' ? `<button class="toggle-row" id="ebw" aria-pressed="${!!e.bwOnly}" style="margin-top:12px"><span><b>Nur mit Eigengewicht</b><span class="small muted" style="display:block">Ohne Gewichtsfeld – der Coach steigert über Wiederholungen${e.hold ? ' bzw. Haltezeit' : ''} statt Kilos</span></span><span class="switch ${e.bwOnly ? 'on' : ''}"></span></button>` : ''}
    ${hist.length > 1 && e.type !== 'cardio' ? `<div class="section card">${lineChart(hist.slice().reverse().map(h => ({ x: h.date, y: Math.max(...h.sets.map(s => (e.hold ? s.r : s.w) || 0)) })))}</div>` : ''}
    <div class="section"><p class="eyebrow">Verlauf</p>
      ${hist.length ? hist.slice(0, 8).map(h => `<div class="pr-row" style="grid-template-columns:70px 1fr"><span class="muted small">${fmtDate(h.date)}</span><span>${esc(setsSummary(h.sets, e))}</span></div>`).join('') : '<p class="muted small">Noch keine Einträge. Nach dem ersten Training siehst du hier deinen Verlauf.</p>'}
    </div>
    ${active && !active.entries.some(x => x.exId === id) ? `<button class="btn btn-lime btn-block section" id="addto">${ICON.plus} Zum laufenden Training</button>` : ''}`, body => {
    $('#enote', body).onclick = () => noteSheet(id, () => exerciseSheet(id));
    $('#efav', body).onclick = ev => {
      const on = toggleFavEx(id); const b = ev.currentTarget;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      toast(on ? 'Als Favorit markiert' : 'Kein Favorit mehr');
      if (route.last === 'uebungen') renderUebungen.draw?.();
    };
    $('#ebw', body)?.addEventListener('click', ev => {
      const on = !isBwOnly(id); setBwOnly(id, on);
      const b = ev.currentTarget; b.setAttribute('aria-pressed', on); $('.switch', b).classList.toggle('on', on);
      // Im laufenden Training die noch offenen Sätze anpassen
      const act = db.activeSession(); const en = act?.entries.find(x => x.exId === id);
      if (en && on) { en.sets.forEach(x => { if (!x.done) x.w = 0; }); db.saveSession(act); }
      toast(on ? 'Nur Eigengewicht – ohne Gewichtsfeld' : 'Mit Gewicht');
      if (route.last === 'training') renderTraining();
    });
    bindRecovery(body);
    $('#addto', body)?.addEventListener('click', () => {
      active.entries.push(newEntry(id)); db.saveSession(active); closeSheet(); go('training');
    });
  });
}

// Notiz zu einer Übung, z. B. Sitzeinstellung oder Griff. Erscheint bei jedem Training.
function noteSheet(exId, after) {
  const e = ex(exId);
  openSheet(`<div class="sheet-grip"></div>
    <p class="eyebrow">Notiz</p><h2 class="h-display h-lg" style="margin-bottom:14px">${esc(e.name)}</h2>
    <textarea id="ntxt" class="input textarea" rows="3" maxlength="200" placeholder="z. B. Sitz Stufe 4, Rückenlehne 2, enger Griff">${esc(db.note(exId))}</textarea>
    <div class="row" style="margin-top:12px">
      <button class="btn btn-lime" id="nsave" style="flex:1">Speichern</button>
      ${db.note(exId) ? '<button class="btn btn-ghost" id="ndel">Löschen</button>' : ''}
    </div>`, body => {
    const ta = $('#ntxt', body); setTimeout(() => ta.focus(), 250);
    $('#nsave', body).onclick = () => { db.setNote(exId, ta.value.trim()); closeSheet(); toast('Notiz gespeichert'); after?.(); };
    $('#ndel', body)?.addEventListener('click', () => { db.setNote(exId, ''); closeSheet(); after?.(); });
  });
}

// Aktueller Stand einer Übung: höchstes Gewicht der letzten Einheit.
function currentLabel(e) {
  const last = db.historyFor(e.id)[0];
  if (!last) return null;
  if (e.type === 'cardio') return { main: `${last.sets[0]?.min || 0} min`, sub: fmtDate(last.date) };
  const w = Math.max(...last.sets.map(s => s.w || 0));
  const r = Math.max(...last.sets.filter(s => (s.w || 0) === w).map(s => s.r || 0));
  if (e.hold) return { main: `${r} s`, sub: `${w ? `+${fmtKg(w)} kg · ` : ''}${fmtDate(last.date)}` };
  return { main: w ? `${fmtKg(w)} kg` : 'Körpergewicht', sub: `× ${r} · ${fmtDate(last.date)}` };
}

// Auswahl von Übungen. onPick bekommt die IDs in der gewählten Reihenfolge.
// single = true: ein Tippen wählt die Übung sofort (für das laufende Training).
function exercisePicker(onPick, exclude = [], cta = 'Hinzufügen', single = false) {
  let g = 'alle';
  const picked = [];
  const mrec = recoveryByMuscle(), grec = recoveryByGroup(mrec);
  const tiredList = Object.keys(MUSCLES).filter(m => mrec[m].since && mrec[m].pct < 75).sort((a, b) => mrec[a].pct - mrec[b].pct);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg">${single ? 'Was machst du jetzt?' : 'Übungen wählen'}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <div class="search-wrap">${ICON.search}<input class="search" id="pq" placeholder="Latzug" autocomplete="off" aria-label="Übung suchen"></div>
    ${single && tiredList.length ? `<p class="small muted rec-hint">Erholt sich noch: ${tiredList.map(m => `<span class="nowrap"><span class="rdot" style="background:${recColor(mrec[m].pct)}"></span>${MUSCLES[m].label} ${mrec[m].pct} %</span>`).join(', ')}<br>Alles andere ist erholt.</p>` : ''}
    <div class="chips" id="pchips"><button class="chip on" data-g="alle">Alle</button>${favExIds().length ? '<button class="chip" data-g="fav">★ Favoriten</button>' : ''}${Object.entries(GROUPS).map(([k, v]) => `<button class="chip" data-g="${k}"><span class="dot" style="background:${v.color}"></span>${v.label}${grec[k] && grec[k].pct < 100 ? `<span class="chip-rec" style="color:${recColor(grec[k].pct)}">${grec[k].pct} %</span>` : ''}</button>`).join('')}</div>
    <div class="grid3 ${single ? 'single' : ''}" id="plist"></div>
    ${single ? '' : '<div class="picker-foot"><button class="btn btn-lime btn-block" id="pgo"></button></div>'}`, body => {
    const foot = () => {
      const b = $('#pgo', body);
      if (!b) return;
      b.textContent = picked.length ? `${cta} (${picked.length})` : 'Tippe Übungen an';
      b.classList.toggle('btn-lime', picked.length > 0);
    };
    const draw = () => {
      const q = $('#pq', body).value.toLowerCase();
      const favs = favExIds();
      $('#plist', body).innerHTML = allExercises().filter(e => !exclude.includes(e.id) && (g === 'alle' || (g === 'fav' ? favs.includes(e.id) : e.group === g)) && e.name.toLowerCase().includes(q))
        .sort((a, b) => favs.includes(b.id) - favs.includes(a.id))
        .map(e => {
          const cur = currentLabel(e);
          const n = picked.indexOf(e.id) + 1;
          const r = exerciseRecovery(e, mrec);
          return `<button class="pick ${n ? 'on' : ''}" data-id="${e.id}">${img(e)}<span class="pick-n">${n || ''}</span>${r !== null && r < 90 ? `<span class="pick-rec" style="background:${recColor(r)}" title="Hauptmuskel zu ${r} % erholt">${r} %</span>` : ''}
            <span class="pick-name">${favs.includes(e.id) ? '<span class="lime">★</span> ' : ''}${esc(e.name)}</span>
            <span class="pick-cur">${cur ? `<b>${esc(cur.main)}</b> ${esc(cur.sub)}` : '<span class="muted">Noch nicht gemacht</span>'}</span></button>`;
        }).join('') + `<button class="pick pick-add" id="pcustom">${ICON.plus}<span class="pick-name">Eigene Übung anlegen</span><span class="pick-cur muted">${q ? `„${esc($('#pq', body).value.trim())}“ fehlt?` : 'Fehlt eine Übung?'}</span></button>`;
      $('#pcustom', body).onclick = () => customExerciseSheet(id => {
        // Neue Übung direkt übernehmen: einzeln sofort, sonst zur Auswahl hinzufügen
        if (single) { closeSheet(); onPick([id]); return; }
        closeSheet(); onPick([...picked, id]);
      }, $('#pq', body).value.trim());
      $$('#plist [data-id]', body).forEach(b => b.onclick = () => {
        if (single) { closeSheet(); onPick([b.dataset.id]); return; }
        const i = picked.indexOf(b.dataset.id);
        if (i >= 0) picked.splice(i, 1); else picked.push(b.dataset.id);
        draw(); foot();
      });
    };
    $('#pq', body).oninput = draw;
    $$('#pchips button', body).forEach(b => b.onclick = () => { g = b.dataset.g; $$('#pchips button', body).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    if ($('#pgo', body)) $('#pgo', body).onclick = () => { if (!picked.length) { toast('Wähle mindestens eine Übung'); return; } closeSheet(); onPick([...picked]); };
    draw(); foot();
  });
}

function customExerciseSheet(onSaved = null, preName = '') {
  openSheet(`<div class="sheet-grip"></div><h2 class="h-display h-lg" style="margin-bottom:14px">Eigene Übung</h2>
    <div class="field"><label for="cn">Name</label><input id="cn" class="input" placeholder="Hip Thrust" maxlength="40" autocomplete="off" value="${esc(preName ? preName.charAt(0).toUpperCase() + preName.slice(1) : '')}"></div>
    <div class="field"><label for="cg">Muskelgruppe</label><select id="cg" class="select">${Object.entries(GROUPS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></div>
    <div class="field"><label>Art</label><div class="seg" id="ct"><button class="on" data-v="kraft">Kraft</button><button data-v="cardio">Cardio</button></div></div>
    <div class="field"><label>Kleinster Gewichtssprung</label><div class="seg" id="cs"><button data-v="1">1 kg</button><button class="on" data-v="2.5">2,5 kg</button><button data-v="5">5 kg</button></div></div>
    <div class="field"><label>Foto vom Gerät (optional)</label><input type="file" id="cp" accept="image/*" capture="environment" class="small"></div>
    <div class="err" id="cerr"></div>
    <button class="btn btn-lime btn-block" id="csave">${onSaved ? 'Speichern und hinzufügen' : 'Speichern'}</button>`, body => {
    let type = 'kraft', step = 2.5, photo = null;
    $$('#ct button', body).forEach(b => b.onclick = () => { type = b.dataset.v; $$('#ct button', body).forEach(x => x.classList.toggle('on', x === b)); });
    $$('#cs button', body).forEach(b => b.onclick = () => { step = Number(b.dataset.v); $$('#cs button', body).forEach(x => x.classList.toggle('on', x === b)); });
    $('#cn', body).oninput = () => $('#cerr', body).textContent = '';
    $('#cp', body).onchange = async e => { const f = e.target.files[0]; if (f) photo = await shrinkImage(f, 480); };
    $('#csave', body).onclick = () => {
      const name = $('#cn', body).value.trim();
      if (!name) { $('#cerr', body).textContent = 'Gib einen Namen ein.'; return; }
      const group = $('#cg', body).value;
      const id = 'c_' + db.uid();
      db.addCustomExercise({ id, name, group: type === 'cardio' ? 'cardio' : group, type, step, photo, custom: true });
      toast('Übung gespeichert');
      if (onSaved) { onSaved(id); return; }
      closeSheet(); renderUebungen();
    };
  });
}

function shrinkImage(file, max) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height));
      const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k;
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.8));
    }; im.onerror = rej; im.src = r.result; };
    r.onerror = rej; r.readAsDataURL(file);
  });
}

// ---------- Plan ----------
function renderPlan() {
  const plan = db.plan();
  const q = location.hash.split('?')[1];
  if (['woche', 'eigene', 'uebungen', 'fortschritt'].includes(q)) { setPlanTab(q); history.replaceState(null, '', '#/plan'); }
  const tab = planTab || prefs.trainTab || 'fortschritt';
  if (tab === 'uebungen') { history.replaceState(null, '', '#/uebungen'); route.last = 'uebungen'; return renderUebungen(); }
  if (tab === 'fortschritt') { history.replaceState(null, '', '#/fortschritt'); route.last = 'fortschritt'; return renderFortschritt(); }
  if (tab === 'eigene') return renderMyPlans();
  if (!plan || renderPlan.wizard) return renderWizard(plan);
  const g = GOALS[plan.goal];
  const ti = todayIdx();
  const sample = exerciseTargets({ type: 'kraft', compound: true }, plan.goal, plan.level);
  const iso = exerciseTargets({ type: 'kraft' }, plan.goal, plan.level);
  view.innerHTML = `
    ${topBar('Coach',`${plan.days} Tage · ${LEVELS[plan.level].label}`)}
    ${planSeg('woche')}
    <div class="hero hero-rest" style="min-height:0">
      <span class="tag">Ziel</span>
      <h2 class="h-display h-xl" style="margin:10px 0 6px">${g.label}</h2>
      <p class="muted small" style="margin:0">${esc(g.tip)}</p>
      <div class="kv">
        <div><b>${sample.sets}</b><span>Sätze</span></div>
        <div><b>${sample.repMin}–${iso.repMax}</b><span>Wdh</span></div>
        <div><b>${iso.rest}–${sample.rest} s</b><span>Pause</span></div>
      </div>
      <p class="small muted" style="margin:10px 0 0">Cardio: ${esc(g.cardio.note)}</p>
    </div>
    <div class="section">
      <div class="section-head"><h2 class="h-display h-md">Woche</h2><span class="small muted">Tag antippen zum Ändern</span></div>
      <div class="stack">
        ${WEEKDAYS.map((d, i) => {
          const t = plan.week[i] && plan.templates[plan.week[i]];
          return t
            ? `<button class="plan-day ${i === ti ? 'today' : ''}" data-day="${i}" style="text-align:left"><span class="wd">${d}</span><div><div class="tn">${esc(t.name)}</div><div class="small muted">${t.items.length} Übungen</div></div><div class="thumbs">${t.items.filter(x => ex(x.exId)?.type !== 'cardio').slice(0, 3).map(x => img(ex(x.exId))).join('')}</div></button>`
            : `<button class="plan-day rest ${i === ti ? 'today' : ''}" data-day="${i}" style="text-align:left"><span class="wd">${d}</span><div class="muted">Ruhetag</div><span></span></button>`;
        }).join('')}
      </div>
    </div>
    <div class="section">
      <div class="section-head"><h2 class="h-display h-md">Einheiten</h2></div>
      <div class="stack">${Object.values(plan.templates).map(t => `<button class="card row between" data-tpl="${t.id}" style="text-align:left"><div><div class="tn h-display h-md">${esc(t.name)}</div><div class="small muted">${t.items.map(x => esc(ex(x.exId)?.name)).join(' · ')}</div></div>${ICON.edit}</button>`).join('')}</div>
    </div>
    <button class="btn btn-ghost btn-block section" id="replan">Ziel oder Tage ändern</button>
    <button class="link-btn" id="delplan" style="margin:14px auto 0;color:var(--hot)">${ICON.trash} Coach-Plan löschen</button>`;
  bindTop(); bindPlanSeg();
  $$('[data-day]').forEach(b => b.onclick = () => daySheet(Number(b.dataset.day)));
  $$('[data-tpl]').forEach(b => b.onclick = () => templateSheet(b.dataset.tpl));
  $('#replan').onclick = () => { renderPlan.wizard = true; renderPlan(); };
  $('#delplan').onclick = deleteCoachPlan;
}

// Coach-Plan löschen: Trainingswerte und Verlauf bleiben, die Einheiten verschwinden aus Woche und Trainingsplan
function deleteCoachPlan() {
  const plan = db.plan(); if (!plan) return;
  if (!confirm('Coach-Plan wirklich löschen?\n\nDie Einheiten verschwinden aus deiner Woche und dem Trainingsplan. Deine bisherigen Trainings und Gewichte bleiben erhalten.')) return;
  // Bisherige Trainings behalten ihren Namen, auch ohne Plan
  for (const s of db.sessions()) {
    const t = s.templateId && plan.templates[s.templateId];
    if (t && !s.tplName) { s.tplName = t.name; db.saveSession(s); }
  }
  // Einzeln eingetragene Coach-Einheiten aus dem Trainingsplan entfernen
  const tp = myTrainPlan(); const rest = tp.filter(x => x.kind !== 'tpl' && !(x.skip && plan.templates[x.skip]));
  if (rest.length !== tp.length) saveTrainPlan(rest);
  db.setPlan(null);
  renderPlan.wizard = false;
  toast('Coach-Plan gelöscht');
  renderPlan();
}

function renderWizard(existing) {
  const st = { goal: existing?.goal || 'muskelaufbau', level: existing?.level || 'einsteiger', days: existing?.days || 3, weekdays: existing?.weekdays ? [...existing.weekdays] : [0, 2, 4] };
  const draw = () => {
    view.innerHTML = `
      ${topBar('Plan<br><span class="lime">erstellen</span>', 'In drei Schritten')}
      ${existing ? '' : `${planSeg('woche')}<p class="small muted" style="margin:-6px 0 16px">Der Coach erstellt dir einen Wochenplan mit festen Tagen und passt die Gewichte an – oder du stellst dir unter „Meine Pläne“ selbst etwas zusammen, ohne festen Tag.</p>`}
      <p class="eyebrow">1 · Dein Ziel</p>
      <div class="goal-grid">${Object.entries(GOALS).map(([k, g]) => `<button class="goal ${st.goal === k ? 'on' : ''}" data-goal="${k}"><span class="t">${g.label}</span><span class="s">${g.short}</span></button>`).join('')}</div>
      <div class="info-box section" style="margin-top:12px">${esc(GOALS[st.goal].tip)}</div>
      <p class="eyebrow section">2 · Erfahrung</p>
      <div class="seg" id="lvl">${Object.entries(LEVELS).map(([k, l]) => `<button class="${st.level === k ? 'on' : ''}" data-v="${k}">${l.label}<span style="display:block;font-size:11px;opacity:.6;font-weight:500;line-height:1">${l.short}</span></button>`).join('')}</div>
      <p class="eyebrow section">3 · Wie oft pro Woche?</p>
      <div class="seg" id="days">${[2, 3, 4, 5].map(n => `<button class="${st.days === n ? 'on' : ''}" data-v="${n}">${n} ×</button>`).join('')}</div>
      <p class="small muted" style="margin:12px 0 8px">Wähle ${st.days} Trainingstage – idealerweise mit Ruhetagen dazwischen:</p>
      <div class="daypick" id="wd">${WEEKDAYS.map((d, i) => `<button class="${st.weekdays.includes(i) ? 'on' : ''}" data-v="${i}">${d}</button>`).join('')}</div>
      <div class="err" id="werr" style="margin-top:8px"></div>
      <button class="btn btn-lime btn-block" id="gen" style="margin-top:6px">Plan erstellen</button>
      ${existing ? '<button class="btn btn-block" id="cancel" style="background:transparent;margin-top:8px">Abbrechen</button>' : ''}`;
    bindTop(); bindPlanSeg();
    $$('[data-goal]').forEach(b => b.onclick = () => { st.goal = b.dataset.goal; draw(); });
    $$('#lvl button').forEach(b => b.onclick = () => { st.level = b.dataset.v; draw(); });
    $$('#days button').forEach(b => b.onclick = () => {
      st.days = Number(b.dataset.v);
      st.weekdays = ({ 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5] })[st.days];
      draw();
    });
    $$('#wd button').forEach(b => b.onclick = () => {
      const v = Number(b.dataset.v);
      st.weekdays = st.weekdays.includes(v) ? st.weekdays.filter(x => x !== v) : [...st.weekdays, v];
      $('#werr').textContent = '';
      b.classList.toggle('on');
    });
    $('#gen').onclick = () => {
      if (st.weekdays.length !== st.days) { $('#werr').textContent = `Wähle genau ${st.days} Tage (aktuell ${st.weekdays.length}).`; return; }
      if (existing && !confirm('Der bisherige Plan wird ersetzt. Deine Trainingswerte bleiben erhalten.')) return;
      db.setPlan(generatePlan(st));
      renderPlan.wizard = false;
      toast('Plan erstellt');
      renderPlan();
    };
    $('#cancel')?.addEventListener('click', () => { renderPlan.wizard = false; renderPlan(); });
  };
  draw();
}

function daySheet(day) {
  const plan = db.plan();
  openSheet(`<div class="sheet-grip"></div><h2 class="h-display h-lg" style="margin-bottom:14px">${WEEKDAYS[day]}: was trainierst du?</h2>
    <div class="stack">
      ${Object.values(plan.templates).map(t => `<button class="card row between ${plan.week[day] === t.id ? 'on' : ''}" data-v="${t.id}" style="text-align:left;${plan.week[day] === t.id ? 'outline:2px solid var(--lime)' : ''}"><span class="h-display h-md">${esc(t.name)}</span><span class="small muted">${t.items.length} Übungen</span></button>`).join('')}
      <button class="btn btn-ghost btn-block" data-v="">Ruhetag</button>
    </div>`, body => {
    $$('[data-v]', body).forEach(b => b.onclick = () => {
      if (b.dataset.v) plan.week[day] = b.dataset.v; else delete plan.week[day];
      plan.days = Object.keys(plan.week).length; plan.weekdays = Object.keys(plan.week).map(Number);
      db.setPlan(plan); closeSheet(); renderPlan();
    });
  });
}

function templateSheet(id) {
  const plan = db.plan();
  const t = plan.templates[id];
  const draw = body => {
    body.innerHTML = `<div class="sheet-grip"></div>
      <div class="row between" style="margin-bottom:10px"><h2 class="h-display h-lg">${esc(t.name)}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
      ${t.items.map((it, i) => { const e = ex(it.exId); const tg = exerciseTargets(e, plan.goal, plan.level); return `<div class="tpl-item">${img(e)}<div><div style="font-weight:600">${esc(e.name)}</div><div class="small muted">${e.type === 'cardio' ? `${tg.minutes} min` : `${tg.sets} × ${tg.repMin}–${tg.repMax} ${e.hold ? 's' : 'Wdh'}`}</div></div>
        <div class="row" style="gap:4px"><button class="icon-btn" data-up="${i}" aria-label="nach oben">${ICON.up}</button><button class="icon-btn" data-down="${i}" aria-label="nach unten">${ICON.down}</button><button class="icon-btn" data-del="${i}" aria-label="entfernen" style="color:var(--hot)">${ICON.trash}</button></div></div>`; }).join('')}
      <button class="btn btn-ghost btn-block section" id="tadd">${ICON.plus} Übung hinzufügen</button>`;
    const saveDraw = () => { db.setPlan(plan); draw(body); };
    $$('[data-up]', body).forEach(b => b.onclick = () => { const i = +b.dataset.up; if (i > 0) { [t.items[i - 1], t.items[i]] = [t.items[i], t.items[i - 1]]; saveDraw(); } });
    $$('[data-down]', body).forEach(b => b.onclick = () => { const i = +b.dataset.down; if (i < t.items.length - 1) { [t.items[i + 1], t.items[i]] = [t.items[i], t.items[i + 1]]; saveDraw(); } });
    $$('[data-del]', body).forEach(b => b.onclick = () => { t.items.splice(+b.dataset.del, 1); saveDraw(); });
    $('#tadd', body).onclick = () => exercisePicker(ids => { ids.forEach(exId => t.items.push({ exId })); db.setPlan(plan); renderPlan(); templateSheet(id); }, t.items.map(x => x.exId));
  };
  openSheet('', body => draw(body));
  $('#sheet').onclick = e => { if (e.target.closest('[data-close]')) { closeSheet(); renderPlan(); } };
}

// ---------- Fortschritt ----------
let progEx = null, progTab = 'trainings';
const isWork = x => x.done && !x.warm;
const sessionVolume = s => s.entries.reduce((b, en) => b + en.sets.filter(isWork).reduce((c, x) => c + (x.w || 0) * (x.r || 0), 0), 0);
const fmtTons = kg => `${(kg / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} t`;
const sessionName = s => s.outdoor ? (ex(s.entries[0]?.exId)?.name || 'Draußen') : (s.templateId && db.plan()?.templates[s.templateId]?.name) || s.tplName || (s.myPlanId && myPlans().find(x => x.id === s.myPlanId)?.name) || 'Freies Training';
// Dauer: Start bis Ende, plus Cardio, das (teilweise) vor dem Start lag – z. B. Laufband gemacht und erst danach eingetragen.
// Ein Cardio-Satz deckt die Minuten vor dem Abhaken ab; liegt davon etwas vor dem Trainingsstart, kommt es dazu.
function sessionMinutes(s) {
  if (!s.end) return null;
  const start = new Date(s.date).getTime(), end = new Date(s.end).getTime();
  let extra = 0;
  if (!s.outdoor) for (const e of s.entries) {
    if (ex(e.exId)?.type !== 'cardio') continue;
    for (const x of e.sets) {
      const m = Number(x.min); if (!x.done || !(m > 0) || !x.at) continue;
      const from = new Date(x.at).getTime() - m * 60000;
      extra += Math.min(m, Math.max(0, (start - from) / 60000));
    }
  }
  return Math.max(1, Math.round((end - start) / 60000 + extra));
}

// ---------- Training draußen ----------
const fmtDec = (n, d = 1) => Number(n).toLocaleString('de-DE', { maximumFractionDigits: d });
const fmtMinSec = m => { const t = Math.round(m * 60); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
function paceText(a, min, km) {
  if (!a || !min || !km) return '';
  if (a.unit === 'speed') return `${fmtDec(km / (min / 60))} km/h`;
  if (a.unit === 'swim') return `${fmtMinSec(min / (km * 10))} min/100 m`;
  return `${fmtMinSec(min / km)} min/km`;
}
const distText = (a, km) => !km ? '' : a?.unit === 'swim' ? `${fmtDec(km * 1000, 0)} m` : `${fmtDec(km, 2)} km`;
function outdoorSummary(s) {
  const a = ex(s.entries[0]?.exId), x = s.entries[0]?.sets[0] || {};
  return [x.min ? `${x.min} min` : '', distText(a, x.km), paceText(a, x.min, x.km)].filter(Boolean).join(' · ');
}

// opts: { act, spec (geplante Einheit, wird angezeigt), date }
function outdoorSheet(id = null, opts = {}) {
  const old = id ? db.sessions().find(s => s.id === id) : null;
  const last = [...db.sessions()].filter(s => s.outdoor).sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  let act = old?.entries[0]?.exId || opts.act || last?.entries[0]?.exId || OUTDOOR[0].id;
  const ox = old?.entries[0]?.sets[0] || {};
  const startDate = old ? keyOf(new Date(old.date)) : opts.date && opts.date <= todayKey() ? opts.date : todayKey();
  const swim = () => ex(act).unit === 'swim';
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg" style="margin:0">${old ? 'Eintrag bearbeiten' : 'Ausdauer eintragen'}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    ${opts.spec && !old ? `<div class="card run-card" style="margin-bottom:12px"><p class="eyebrow" style="margin:0 0 8px">Geplant</p>${runSpecHtml(opts.spec)}</div>` : ''}
    ${old ? '' : `<button class="btn btn-ghost btn-block" id="odImp" style="margin-bottom:6px">${ICON.upload} Aus Garmin Connect importieren (GPX/TCX)</button>
      <p class="tiny-hint" style="margin:0 0 12px">Garmin Connect im Browser → Aktivität → Zahnrad → „Als TCX exportieren“. Mit Datei gibt es Strecke, Splits und Pulszonen dazu.</p>`}
    ${old?.track ? '<p class="tiny-hint" style="margin:0 0 10px">Aus einer Datei importiert – Strecke, Splits und Puls bleiben erhalten.</p>' : ''}
    <div class="out-acts">${OUTDOOR.map(a => `<button class="out-act ${a.id === act ? 'on' : ''}" data-act="${a.id}">${img(a)}<span>${a.name}</span></button>`).join('')}</div>
    <p class="eyebrow" style="margin:16px 0 6px">Wann</p>
    <div class="seg" id="odDay"><button data-d="${todayKey()}">Heute</button><button data-d="${addDays(todayKey(), -1)}">Gestern</button><label class="od-date"><input class="input" type="date" id="odDate" value="${startDate}" max="${todayKey()}"></label></div>
    <div class="od-grid">
      <label class="field"><span class="eyebrow">Dauer</span><span class="od-in"><input class="input" type="number" inputmode="numeric" id="odMin" min="1" max="1440" value="${ox.min || ''}" placeholder="45"><span class="muted">min</span></span></label>
      <label class="field"><span class="eyebrow">Strecke <span class="muted">(optional)</span></span><span class="od-in"><input class="input" type="number" inputmode="decimal" step="any" id="odKm" min="0" placeholder=""><span class="muted" id="odUnit"></span></span></label>
    </div>
    <p class="small muted" id="odPace" style="min-height:1.4em;margin:8px 0 0"></p>
    <label class="field" style="margin-top:8px"><span class="eyebrow">Notiz <span class="muted">(optional)</span></span><input class="input" id="odNote" maxlength="200" value="${esc(old?.note || '')}" placeholder="Intervalle, Runde am See"></label>
    <p class="small" id="odErr" style="color:var(--hot);min-height:1.2em;margin:6px 0 0"></p>
    <button class="btn btn-lime btn-block" id="odSave">${old ? 'Speichern' : 'Eintragen'}</button>
    ${old ? '<button class="btn btn-block btn-danger" id="odDel" style="background:transparent;margin-top:8px">Eintrag löschen</button>' : ''}`, body => {
    const km = $('#odKm', body), min = $('#odMin', body), date = $('#odDate', body);
    const setKmField = kmVal => { km.value = kmVal ? (swim() ? Math.round(kmVal * 1000) : +kmVal.toFixed(2)) : ''; };
    const readKm = () => { const v = parseFloat(String(km.value).replace(',', '.')); return v > 0 ? (swim() ? v / 1000 : v) : 0; };
    const refresh = () => {
      $('#odUnit', body).textContent = swim() ? 'm' : 'km';
      km.placeholder = swim() ? '1000' : '5';
      $('#odPace', body).textContent = paceText(ex(act), +min.value, readKm());
      $$('#odDay button', body).forEach(b => b.classList.toggle('on', b.dataset.d === date.value));
    };
    setKmField(ox.km); refresh();
    $$('.out-act', body).forEach(b => b.onclick = () => {
      const kmVal = readKm(); act = b.dataset.act; setKmField(kmVal);
      $$('.out-act', body).forEach(x => x.classList.toggle('on', x === b)); refresh();
    });
    $$('#odDay button', body).forEach(b => b.onclick = () => { date.value = b.dataset.d; refresh(); });
    $('#odImp', body)?.addEventListener('click', () => pickTrackFiles({ spec: opts.spec || { act } }));
    [min, km, date].forEach(i => i.oninput = () => { $('#odErr', body).textContent = ''; refresh(); });
    $('#odSave', body).onclick = () => {
      const m = Math.round(+min.value);
      if (!m || m < 1 || m > 1440) { $('#odErr', body).textContent = 'Gib die Dauer in Minuten ein.'; min.focus(); return; }
      if (!date.value || date.value > todayKey()) { $('#odErr', body).textContent = 'Wähle ein Datum bis heute.'; return; }
      // Startzeit: heute = jetzt minus Dauer, frühere Tage = 18 Uhr bzw. alte Uhrzeit
      let start;
      if (old && keyOf(new Date(old.date)) === date.value) start = new Date(old.date);
      else if (date.value === todayKey()) start = new Date(Date.now() - m * 60000);
      else { start = parseKey(date.value); start.setHours(18, 0, 0, 0); }
      const kmVal = readKm();
      const note = $('#odNote', body).value.trim();
      db.saveSession({
        id: old?.id || db.uid(), date: start.toISOString(), end: new Date(start.getTime() + m * 60000).toISOString(),
        templateId: null, finished: true, outdoor: true, ...(note ? { note } : {}),
        ...(old?.track ? { track: old.track, src: old.src, ...(old.title ? { title: old.title } : {}) } : {}),
        entries: [{ exId: act, sets: [{ min: m, ...(kmVal ? { km: +kmVal.toFixed(3) } : {}), done: true }] }],
      });
      closeSheet(); toast(old ? 'Gespeichert' : `${ex(act).name} eingetragen`); route();
    };
    $('#odDel', body)?.addEventListener('click', () => {
      if (!confirm('Diesen Eintrag endgültig löschen?')) return;
      db.deleteSession(old.id); closeSheet(); toast('Eintrag gelöscht'); route();
    });
  });
}

// ---------- Verbindungen: andere Personen, Freigaben pro Person ----------
// Nur im Cloud-Modus (braucht setup-verbindungen.sql). Für jede verbundene Person wird eine eigene
// Zusammenfassung veröffentlicht, die nur die Bereiche enthält, die du genau dieser Person freigibst.
// Rezepte regelt Supabase direkt (Zugriffsregeln nach Freigabe „recipes“ / „edit“).
const PARTNER_KEY = 'gymlog.conns';
let connCache = (() => { try { return JSON.parse(localStorage.getItem(PARTNER_KEY)) || {}; } catch { return {}; } })();
let publishTimer = null, partnerBusy = false;
const partnerAvailable = () => db.cloudEnabled && !!db.currentUser();
function connState() {
  const u = db.currentUser()?.id;
  if (connCache.uid !== u) connCache = { uid: u, list: [] };
  connCache.list ||= [];
  return connCache;
}
const saveConnCache = () => localStorage.setItem(PARTNER_KEY, JSON.stringify(connCache));
const conns = () => partnerAvailable() ? connState().list : [];
const connById = id => conns().find(c => c.id === id);
const connName = c => c?.data?.name || 'Neue Verbindung';
const connInitial = c => (connName(c)[0] || '?').toUpperCase();
const isPaired = () => conns().length > 0;
// grants: was ich der Person freigebe · granted: was die Person mir freigibt
const grants = (c, k, sub) => !!(sub ? c?.mine?.[k]?.[sub] : c?.mine?.[k]);
const granted = (c, k, sub) => !!(sub ? c?.theirs?.[k]?.[sub] : c?.theirs?.[k]);
const namesOf = list => { const n = list.map(connName); return n.length <= 2 ? n.join(' und ') : `${n.slice(0, -1).join(', ')} und ${n[n.length - 1]}`; };
const PERMS = [
  { k: 'training', label: 'Training', hint: 'Trainings der letzten zwei Wochen – Name, Dauer, Übungen, keine Gewichte' },
  { k: 'cycle', label: 'Zyklusphase', hint: 'Nur Phase, Zyklustag und erwartete Periode – keine Einträge oder Beschwerden', feature: () => !!db.setting('diary') },
  { k: 'recipes', label: 'Rezepte', hint: 'deine Rezepte ansehen, kochen und einplanen' },
  { k: 'edit', label: 'Meine Rezepte bearbeiten', hint: 'darf deine Rezepte auch ändern und löschen', parent: 'recipes' },
  { k: 'plan', label: 'Wochenplan', hint: 'was du zum Essen eingeplant hast' },
  { k: 'lists', sub: 'wish', label: 'Wunschliste', hint: 'deine Wünsche (was jemand besorgt, siehst du nie)' },
  { k: 'lists', sub: 'date', label: 'Dates & Ausflüge' },
  { k: 'lists', sub: 'watch', label: 'Filme & Serien' },
  { k: 'money', label: 'Ausgaben', hint: 'eigene Bilanz mit dieser Person, wie bei Splitwise' },
];
const permOn = (p, perm) => !!(perm.sub ? p?.[perm.k]?.[perm.sub] : p?.[perm.k]);
const permList = (p) => PERMS.filter(x => !x.parent && permOn(p, x)).map(x => x.label);
const PARTNER_ERR = {
  setup: 'Verbindungen sind in Supabase noch nicht eingerichtet. Führe einmal setup-verbindungen.sql im SQL Editor aus.',
  invalid_code: 'Der Code stimmt nicht, ist abgelaufen oder wurde schon benutzt.',
  own_code: 'Das ist dein eigener Code – gib ihn der anderen Person.',
  already_linked: 'Ihr seid bereits verbunden.',
  too_many: 'Es sind höchstens 30 Verbindungen möglich.',
  offline: 'Keine Verbindung. Prüfe dein Internet.',
};
const partnerErr = e => PARTNER_ERR[e?.message] || 'Das hat nicht geklappt. Bitte erneut versuchen.';
const PHASE_COLOR = { 'Menstruation': 'var(--hot)', 'Follikelphase': 'var(--lime)', 'Fruchtbare Tage': 'var(--ok)', 'Lutealphase': 'var(--warn)' };
const PHASE_TIP = {
  'Menstruation': 'Oft weniger Energie und Krämpfe – Wärme und ein ruhiger Abend tun gut.',
  'Follikelphase': 'Meist viel Energie – gute Zeit für gemeinsame Aktivitäten.',
  'Fruchtbare Tage': 'Rund um den Eisprung fühlen sich viele besonders fit.',
  'Lutealphase': 'Vor der Periode oft mehr Müdigkeit, Heißhunger oder Gereiztheit.',
};

// Zusammenfassung für genau eine Person – nur freigegebene Bereiche
function buildShared(c) {
  const p = db.activeProfile(); if (!p) return null;
  const out = { v: 2, name: p.name, color: p.color, shareTrainings: grants(c, 'training') };
  if (grants(c, 'training')) {
    const since = Date.now() - 14 * 86400000;
    out.trainings = db.sessions().filter(s => s.finished && new Date(s.date).getTime() >= since)
      .sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10).map(s => ({
        id: s.id, date: s.date, name: sessionName(s), min: sessionMinutes(s),
        ex: s.entries.slice(0, 3).map(e => e.exId), names: s.entries.slice(0, 4).map(e => ex(e.exId)?.name).filter(Boolean),
        ...(s.outdoor ? { outdoor: outdoorSummary(s) } : { n: s.entries.length, sets: s.entries.reduce((a, e) => a + e.sets.filter(isWork).length, 0) }),
      }));
    // 👍 nur für Trainings genau dieser Person
    const theirIds = new Set((c.data?.trainings || []).map(t => t.id)), cut = Date.now() - 30 * 86400000;
    out.kudos = Object.fromEntries(Object.entries(db.setting('kudos') || {}).filter(([id, t]) => theirIds.has(id) && new Date(t).getTime() >= cut));
  }
  if (grants(c, 'cycle') && db.setting('diary')) {
    const diary = db.diary(), info = cycleInfo(diary);
    if (info.hasData) {
      // Phasen für die nächsten 14 Tage, damit die Anzeige auch stimmt, wenn die App ein paar Tage zu bleibt
      const t = todayKey();
      const days = Array.from({ length: 14 }, (_, i) => { const k = addDays(t, i); const st = dayStatus(info, diary, k); return { k, phase: st.phase || null, day: st.cycleDay || null, period: !!st.flow }; });
      out.cycle = { asOf: t, nextStart: info.nextStart, days };
    }
  }
  const lists = {};
  for (const l of LISTS) if (grants(c, 'lists', l.k)) lists[l.k] = myLists()[l.k].filter(x => !x.priv).slice(0, 150).map(({ id, text, note, link, kind, done }) => ({ id, text, note, link, kind, done: !!done }));
  if (Object.keys(lists).length) out.lists = lists;
  if (grants(c, 'money')) { out.exp = myExpenses().filter(e => e.with === c.id); out.groups = myGroups().filter(g => g.with === c.id); }
  if (grants(c, 'plan')) out.plan = sharedPlan();
  return out;
}
async function publishNow() {
  for (const c of conns()) { const data = buildShared(c); if (data) await db.publishTo(c.id, data); }
}
function schedulePublish() { if (!isPaired()) return; clearTimeout(publishTimer); publishTimer = setTimeout(publishNow, 2500); }

async function refreshPartner(force = false) {
  if (!partnerAvailable() || partnerBusy) return;
  const st = connState();
  if (!force && Date.now() - (st.checkedAt || 0) < 60000) return;
  partnerBusy = true; st.checkedAt = Date.now();
  const before = JSON.stringify([st.list, st.setupMissing]);
  const recBefore = JSON.stringify(st.list.map(c => [c.id, c.theirs?.recipes]));
  try {
    const list = await db.linksList() || [];
    const data = list.length ? await db.fetchSharedToMe() : {};
    st.list = list.map(l => ({ id: l.id, since: l.since, mine: l.mine || {}, theirs: l.theirs || {}, data: data[l.id] || null }));
    st.setupMissing = false;
    await migrateConns();
    await publishNow();
  } catch (e) { if (e.message === 'setup') st.setupMissing = true; }
  partnerBusy = false; saveConnCache();
  // Neue oder entzogene Rezept-Freigaben: Sammlung neu laden
  if (JSON.stringify(st.list.map(c => [c.id, c.theirs?.recipes])) !== recBefore && recipesEnabled()) loadRecipes(true).then(() => { if (route.last === 'rezepte' && $('#sheet').hidden) renderRezepte(); });
  if (JSON.stringify([st.list, st.setupMissing]) !== before) updatePartnerUi();
}
// Einmalig: Einstellungen der bisherigen Partner-Verbindung übernehmen (Training, Zyklus, Listen; Ausgaben zuordnen)
async function migrateConns() {
  if (db.setting('connMigrated')) return;
  const list = connState().list; if (!list.length) return;
  const old = list.find(c => c.mine?.migrated) || null;
  if (old) {
    const ls = db.setting('listShare') || {};
    const perms = { ...old.mine, training: db.setting('shareTrainings') !== false, cycle: db.setting('shareCycle') === true,
      lists: Object.fromEntries(LISTS.map(l => [l.k, ls[l.k] !== false])) };
    delete perms.migrated;
    try { await db.permSet(old.id, perms); old.mine = perms; } catch { return; }
    if (myExpenses().some(e => !e.with)) saveExpenses(myExpenses().map(e => e.with ? e : { ...e, with: old.id }));
    if (myGroups().some(g => !g.with)) db.setSetting('expGroups', myGroups().map(g => g.with ? g : { ...g, with: old.id }));
  }
  db.setSetting('connMigrated', true);
}
function updatePartnerUi() {
  const slot = $('#partnerSlot');
  if (slot) { slot.innerHTML = partnerCardsHtml(); bindPartnerCard(slot); }
  const el = $('#ptSettings');
  if (el && !$('#sheet').hidden) { el.innerHTML = partnerSettingsHtml(); bindPartnerSettings($('#sheet')); }
}

const relDay = iso => { const k = keyOf(new Date(iso)); const d = diffDays(k, todayKey()); return d === 0 ? 'Heute' : d === 1 ? 'Gestern' : d < 7 ? WEEKDAYS_LONG[todayIdx(new Date(iso))] : fmtDate(iso); };
const WEEKDAYS_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

function partnerCycleHtml(c) {
  const t = c?.days?.find(x => x.k === todayKey());
  if (!t?.phase) return '';
  const nextIn = c.nextStart ? diffDays(todayKey(), c.nextStart) : null;
  const when = t.period ? 'Periode' : nextIn > 0 && nextIn <= 10 ? `Periode in ca. ${nextIn} ${nextIn === 1 ? 'Tag' : 'Tagen'}` : nextIn === 0 ? 'Periode etwa heute erwartet' : '';
  return `<div class="pt-cycle"><span class="rdot" style="background:${PHASE_COLOR[t.phase]}"></span><div><b>${t.phase}</b>${t.day ? ` <span class="muted">· Zyklustag ${t.day}</span>` : ''}${when ? `<span class="small" style="display:block">${when}</span>` : ''}<span class="small muted" style="display:block">${PHASE_TIP[t.phase]}</span></div></div>`;
}
function partnerTrainingRow(t, kudos) {
  const details = t.outdoor || [t.min ? `${t.min} min` : '', t.n ? `${t.n} Übungen` : ''].filter(Boolean).join(' · ');
  return `<div class="pt-row"><span class="thumbs">${(t.ex || []).slice(0, 1).map(id => img(ex(id) || { id })).join('')}</span>
    <div class="pt-txt"><b>${esc(t.name)}</b><span class="small muted" style="display:block">${relDay(t.date)}${details ? ` · ${esc(details)}` : ''}</span>${!t.outdoor && t.names?.length ? `<span class="small muted ellipsis" style="display:block">${esc(t.names.join(', '))}</span>` : ''}</div>
    <button class="kudo ${kudos[t.id] ? 'on' : ''}" data-kudo="${esc(t.id)}" aria-label="Daumen hoch" aria-pressed="${!!kudos[t.id]}">👍</button></div>`;
}
// Home: eine Karte pro Person, die Training oder Zyklus mit dir teilt
function partnerCardsHtml() { return conns().map(partnerCardHtml).join(''); }
function partnerCardHtml(c) {
  const d = c.data;
  const name = connName(c);
  if (d && !d.trainings && !d.cycle && !d.kudos) return '';
  const kudos = db.setting('kudos') || {};
  const tr = d?.trainings || [];
  // 👍 dieser Person für meine Trainings der letzten 7 Tage
  const mine = db.sessions().filter(s => d?.kudos?.[s.id] && Date.now() - new Date(s.date) < 7 * 86400000).sort((a, b) => new Date(b.date) - new Date(a.date));
  return `<div class="section"><div class="section-head"><h2 class="h-display h-md">${esc(name)}</h2>${tr.length > 3 ? `<button class="small muted" data-pt-all="${esc(c.id)}">Alle ›</button>` : ''}</div>
    <div class="card partner-card">
      ${!d ? '<p class="small muted" style="margin:0">Verbunden. Sobald die andere Person die App öffnet, erscheint hier, was sie mit dir teilt.</p>' : ''}
      ${d ? partnerCycleHtml(d.cycle) : ''}
      ${d && d.trainings ? (tr.length ? tr.slice(0, 3).map(t => partnerTrainingRow(t, kudos)).join('') : '<p class="small muted" style="margin:0">Kein Training in den letzten zwei Wochen.</p>') : ''}
      ${mine.length ? `<p class="small pt-got">👍 von ${esc(name)} für ${mine.length === 1 ? `dein Training (${relDay(mine[0].date)})` : `${mine.length} deiner Trainings`}</p>` : ''}
    </div></div>`;
}
function toggleKudo(id, btn) {
  const k = { ...(db.setting('kudos') || {}) };
  if (k[id]) delete k[id]; else k[id] = new Date().toISOString();
  db.setSetting('kudos', k);
  $$(`[data-kudo="${CSS.escape(id)}"]`).forEach(b => { b.classList.toggle('on', !!k[id]); b.setAttribute('aria-pressed', !!k[id]); });
  if (k[id]) { btn.classList.add('pop'); setTimeout(() => btn.classList.remove('pop'), 400); }
}
function bindPartnerCard(root = document) {
  $$('[data-kudo]', root).forEach(b => b.onclick = () => toggleKudo(b.dataset.kudo, b));
  $$('[data-pt-all]', root).forEach(b => b.onclick = () => partnerListSheet(b.dataset.ptAll));
}
function partnerListSheet(id) {
  const c = connById(id); const d = c?.data; const kudos = db.setting('kudos') || {};
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:10px"><h2 class="h-display h-lg" style="margin:0">${esc(connName(c))}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="small muted" style="margin:0 0 8px">Trainings der letzten zwei Wochen</p>
    <div class="partner-card">${(d?.trainings || []).map(t => partnerTrainingRow(t, kudos)).join('')}</div>`, body => bindPartnerCard(body));
}

// Einstellungen: Liste der Verbindungen
function partnerSettingsHtml() {
  const st = connState();
  if (st.setupMissing) return `<p class="small muted" style="margin:0 0 10px">${PARTNER_ERR.setup}</p><button class="btn btn-sm btn-ghost" id="ptRetry">Erneut prüfen</button>`;
  const list = conns();
  return `<div class="stack">
    ${list.map(c => { const sh = permList(c.mine); return `<button class="toggle-row" data-conn="${esc(c.id)}"><span class="conn-row"><span class="avatar conn-av" style="background:${esc(c.data?.color || 'var(--card-2)')}">${esc(connInitial(c))}</span><span><b>${esc(connName(c))}</b><span class="small muted" style="display:block">${sh.length ? `Du teilst: ${esc(sh.join(', '))}` : 'Du teilst nichts'}</span></span></span><span class="muted">›</span></button>`; }).join('')}
    <button class="toggle-row" id="ptConnect"><span><b>${list.length ? 'Weitere Person verbinden' : 'Mit jemandem verbinden'}</b><span class="small muted" style="display:block">Per Code. Du entscheidest pro Person, was sie sieht.</span></span><span class="muted">${ICON.plus}</span></button>
  </div>`;
}
function bindPartnerSettings(body) {
  $('#ptRetry', body)?.addEventListener('click', () => refreshPartner(true));
  $('#ptConnect', body)?.addEventListener('click', pairSheet);
  $$('[data-conn]', body).forEach(b => b.onclick = () => connSheet(b.dataset.conn));
}

// Eine Verbindung: was ich teile (umschaltbar) und was die Person mit mir teilt
function connSheet(id) {
  const c = connById(id); if (!c) return profileSheet();
  const name = connName(c);
  const rows = PERMS.filter(p => (!p.feature || p.feature()) && (!p.parent || permOn(c.mine, { k: p.parent })));
  const theirs = permList(c.theirs);
  openSheet(`${subHead(esc(name))}
    <p class="eyebrow">Das sieht ${esc(name)} von dir</p>
    <div class="stack">${rows.map((p, i) => { const on = permOn(c.mine, p); return `<button class="toggle-row ${p.parent ? 'conn-sub' : ''}" data-perm="${i}" aria-pressed="${on}"><span><b>${p.label}</b>${p.hint ? `<span class="small muted" style="display:block">${p.hint}</span>` : ''}</span><span class="switch ${on ? 'on' : ''}"></span></button>`; }).join('')}</div>
    <p class="tiny-hint">Änderungen gelten sofort. Abgeschaltetes verschwindet bei ${esc(name)} beim nächsten Öffnen der App.</p>
    <p class="eyebrow section">Das teilt ${esc(name)} mit dir</p>
    <p class="small ${theirs.length ? '' : 'muted'}" style="margin:0">${theirs.length ? esc(theirs.join(', ')) + (granted(c, 'edit') ? ' · du darfst die Rezepte auch bearbeiten' : '') : c.data ? 'Noch nichts.' : `Noch nichts – ${esc(name === 'Neue Verbindung' ? 'die Person' : name)} hat die App seit dem Verbinden noch nicht geöffnet.`}</p>
    <button class="btn btn-block btn-danger section" id="cnUnlink" style="background:transparent">Verbindung trennen</button>`, body => {
    bindBack(body);
    $$('[data-perm]', body).forEach(b => b.onclick = async () => {
      const p = rows[+b.dataset.perm]; const on = !permOn(c.mine, p);
      const next = JSON.parse(JSON.stringify(c.mine || {})); delete next.migrated;
      if (p.sub) next[p.k] = { ...(next[p.k] || {}), [p.sub]: on }; else next[p.k] = on;
      if (p.k === 'recipes' && !on) next.edit = false;
      b.disabled = true;
      try { await db.permSet(c.id, next); c.mine = next; saveConnCache(); publishNow(); connSheet(id); }
      catch (e) { b.disabled = false; toast(partnerErr(e)); }
    });
    $('#cnUnlink', body).onclick = async () => {
      if (!confirm(`Verbindung mit ${name} trennen? Ihr seht danach gegenseitig nichts mehr. Eure eigenen Daten bleiben erhalten.`)) return;
      try {
        await db.unlink(c.id); db.forgetSentTo(c.id);
        connState().list = connState().list.filter(x => x.id !== c.id); saveConnCache();
        toast('Verbindung getrennt'); profileSheet(); if (route.last) route();
      } catch (e) { toast(partnerErr(e)); }
    };
  });
}

function pairSheet() {
  const fmtCode = c => c ? `${c.slice(0, 4)} ${c.slice(4)}` : '';
  const before = new Set(conns().map(c => c.id));
  const afterLink = async () => {
    await refreshPartner(true);
    const fresh = conns().find(c => !before.has(c.id));
    if (fresh) { toast('Verbunden – wähle, was du teilen möchtest'); connSheet(fresh.id); route(); return true; }
    return false;
  };
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:8px"><h2 class="h-display h-lg" style="margin:0">Person verbinden</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="small muted" style="margin:0 0 14px">Eine Person erstellt einen Code, die andere gibt ihn in ihrer App ein. Ein Code gilt einmal und 24 Stunden. Neue Verbindungen sehen anfangs nur das Training – alles Weitere gibst du danach pro Person frei.</p>
    <div class="card"><p class="eyebrow">Code erstellen</p><div id="pcBox"><button class="btn btn-lime btn-block" id="pcMake">Code erstellen</button></div></div>
    <p class="small muted" style="text-align:center;margin:12px 0">oder</p>
    <div class="card"><p class="eyebrow">Code eingeben</p>
      <input class="input pair-input" id="pcIn" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="AB12 CD34" aria-label="Code der anderen Person">
      <button class="btn btn-ghost btn-block" id="pcJoin" style="margin-top:10px">Verbinden</button></div>
    <p class="small" id="pcErr" style="color:var(--hot);min-height:1.2em;margin:10px 0 0"></p>`, body => {
    const err = t => $('#pcErr', body).textContent = t || '';
    const showCode = (c, exp) => {
      $('#pcBox', body).innerHTML = `<div class="pair-code">${fmtCode(c)}</div><p class="small muted" style="margin:4px 0 10px;text-align:center">gilt einmal, bis ${new Date(exp || Date.now() + 864e5).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' })} Uhr</p>
        <div class="row" style="gap:8px"><button class="btn btn-sm btn-ghost" id="pcShare" style="flex:1">Code senden</button><button class="btn btn-sm btn-ghost" id="pcDone" style="flex:1">Ist verbunden</button></div>`;
      $('#pcShare', body).onclick = async () => {
        const text = `Verbinde dich mit mir in Obelix: Einstellungen → Verbindungen → Mit jemandem verbinden → Code ${fmtCode(c)}`;
        try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Text kopiert'); } } catch {}
      };
      $('#pcDone', body).onclick = async () => { if (!(await afterLink())) err('Noch nicht verbunden – die andere Person muss den Code eingeben.'); };
    };
    db.inviteStatus().then(st => { if (st?.code) showCode(st.code, st.expires); })
      .catch(e => { if (e.message === 'setup') err(PARTNER_ERR.setup); });
    $('#pcMake', body).onclick = async e => {
      const btn = e.currentTarget; btn.disabled = true; err();
      try { showCode(await db.inviteCreate()); } catch (x) { err(partnerErr(x)); btn.disabled = false; }
    };
    $('#pcIn', body).oninput = e => { err(); const v = e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 8); e.target.value = v.length > 4 ? `${v.slice(0, 4)} ${v.slice(4)}` : v; };
    $('#pcJoin', body).onclick = async e => {
      const code = $('#pcIn', body).value.replace(/\s/g, '');
      if (code.length !== 8) { err('Der Code hat 8 Zeichen.'); return; }
      const btn = e.currentTarget; btn.disabled = true; err();
      try { await db.inviteJoin(code); if (!(await afterLink())) { closeSheet(); toast('Verbunden'); } }
      catch (x) { err(partnerErr(x)); btn.disabled = false; }
    };
  });
}

function renderFortschritt() {
  setPlanTab('fortschritt');
  const sessions = db.sessions().filter(s => s.finished);
  const tabs = [['trainings', 'Trainings'], ['statistik', 'Statistik'], ['koerper', 'Körper']];
  const seg = `<div class="seg" id="ptab" style="margin-bottom:14px">${tabs.map(([k, l]) => `<button class="${progTab === k ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div>`;
  const bindSeg = () => $$('#ptab button').forEach(b => b.onclick = () => { progTab = b.dataset.v; renderFortschritt(); });
  if (progTab === 'koerper') { renderBody(seg); bindSeg(); return; }
  if (!sessions.length) {
    view.innerHTML = `${progTop('Deine Entwicklung')}${seg}<div class="hero hero-rest"><span class="tag">Noch leer</span><h2 class="h-display h-xl" style="margin:14px 0 8px">Erste Einheit<br>zählt.</h2><p class="muted" style="margin:0">Nach deinem ersten Training siehst du hier alle Trainings, Kurven, Bestwerte und dein Wochenvolumen.</p></div><button class="btn btn-sm btn-ghost section" id="outAdd">+ Ausdauer</button>`;
    bindTop(); bindSeg(); $('#outAdd').onclick = () => outdoorSheet(); return;
  }
  if (progTab === 'trainings') { renderTrainings(sessions, seg); bindSeg(); return; }

  const trained = [...new Set(sessions.flatMap(s => s.entries.map(e => e.exId)))].map(ex).filter(e => e && e.type !== 'cardio' && !e.hold);
  if (!trained.length) {
    view.innerHTML = `${progTop(`${sessions.length} Trainings`)}${seg}${outdoorStatsCard(sessions)}<div class="card section"><p class="muted" style="margin:0">Die Kraft-Statistik erscheint, sobald du eine Kraftübung trainiert hast.</p></div>`;
    bindTop(); bindSeg(); return;
  }
  if (!progEx || !trained.some(e => e.id === progEx)) progEx = trained[0].id;
  const e = ex(progEx);
  const hist = db.historyFor(progEx).slice().reverse();
  const pts = hist.map(h => ({ x: h.date, y: Math.max(...h.sets.map(s => s.w || 0)) }));
  const first = pts[0]?.y || 0, lastW = pts[pts.length - 1]?.y || 0;
  const bestE1 = Math.max(...hist.flatMap(h => h.sets.map(s => e1rm(s.w, s.r))));
  const delta = first ? Math.round((lastW - first) / first * 100) : 0;

  // Volumen der letzten 8 Wochen
  const wk0 = startOfWeek();
  const weeks = Array.from({ length: 8 }, (_, i) => { const d = new Date(wk0); d.setDate(d.getDate() - (7 - i) * 7); return d; });
  const vols = weeks.map((d, i) => {
    const end = new Date(d); end.setDate(end.getDate() + 7);
    return sessions.filter(s => new Date(s.date) >= d && new Date(s.date) < end)
      .reduce((a, s) => a + sessionVolume(s), 0);
  });
  const vmax = Math.max(1, ...vols);

  const prs = trained.map(t => {
    const all = db.historyFor(t.id).flatMap(h => h.sets);
    return { e: t, w: Math.max(0, ...all.map(s => s.w || 0)) };
  }).filter(x => x.w > 0).sort((a, b) => b.w - a.w);

  view.innerHTML = `
    ${progTop(`${sessions.length} Trainings`)}
    ${seg}
    ${outdoorStatsCard(sessions)}
    <select class="select" id="pex" aria-label="Übung wählen">${trained.map(t => `<option value="${t.id}" ${t.id === progEx ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
    <div class="card section" style="margin-top:12px">
      <div class="row between"><div><p class="eyebrow">Höchstes Gewicht je Training</p><div class="num" style="font-size:44px;line-height:1">${fmtKg(lastW)}<span class="muted" style="font-size:20px"> kg</span></div></div>
      <span class="tag ${delta >= 0 ? '' : 'tag-dark'}">${delta >= 0 ? '+' : ''}${delta} % seit Start</span></div>
      ${pts.length > 1 ? lineChart(pts) : '<p class="small muted">Ab dem zweiten Training erscheint hier die Kurve.</p>'}
      <p class="small muted" style="margin:6px 0 0">Geschätztes Maximum (1 Wdh.): <b style="color:var(--text)">${fmtKg(Math.round(bestE1 * 2) / 2)} kg</b></p>
    </div>
    <div class="section card">
      <p class="eyebrow">Bewegtes Gewicht pro Woche</p>
      <div class="bars">${vols.map((v, i) => `<div><i class="${i === 7 ? 'cur' : ''}" style="height:${v / vmax * 100}%"></i><span>${i === 7 ? 'jetzt' : `KW ${kw(weeks[i])}`}</span></div>`).join('')}</div>
    </div>
    <div class="section"><div class="section-head"><h2 class="h-display h-md">Bestwerte</h2></div>
      <div class="card">${prs.map(p => `<div class="pr-row">${img(p.e)}<div style="font-weight:600">${esc(p.e.name)}</div><div class="num" style="font-size:22px">${fmtKg(p.w)} <span class="muted" style="font-size:14px">kg</span></div></div>`).join('')}</div>
    </div>`;
  bindTop(); bindSeg();
  $('#pex').onchange = ev => { progEx = ev.target.value; renderFortschritt(); };
}

// Alle Trainings, nach Kalenderwochen gruppiert (neueste zuerst)
function renderTrainings(sessions, seg) {
  const byWeek = new Map();
  [...sessions].sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(s => {
    const k = startOfWeek(new Date(s.date)).getTime();
    if (!byWeek.has(k)) byWeek.set(k, []);
    byWeek.get(k).push(s);
  });
  const thisWeek = startOfWeek().getTime();
  view.innerHTML = `
    ${progTop(`${sessions.length} Trainings`)}
    ${seg}
    <button class="btn btn-sm btn-ghost" id="outAdd" style="margin-bottom:4px">+ Ausdauer</button>
    ${[...byWeek.entries()].map(([k, list]) => {
      const from = new Date(k), to = new Date(k); to.setDate(to.getDate() + 6);
      const label = k === thisWeek ? 'Diese Woche' : k === thisWeek - 7 * 86400000 ? 'Letzte Woche' : `KW ${kw(from)}`;
      return `<div class="section" style="margin-top:18px">
        <div class="section-head"><h2 class="h-display h-md">${label}</h2><span class="small muted">${fmtDate(from)} – ${fmtDate(to)} · ${list.length} ${list.length === 1 ? 'Training' : 'Trainings'} · ${fmtTons(list.reduce((a, s) => a + sessionVolume(s), 0))}</span></div>
        <div class="stack">${list.map(s => {
          const d = new Date(s.date); const mins = sessionMinutes(s);
          const sets = s.entries.reduce((a, e) => a + e.sets.filter(isWork).length, 0);
          return `<button class="session-card" data-sid="${s.id}">
            <span class="cal"><span>${WEEKDAYS[todayIdx(d)]}</span><b>${d.getDate()}</b></span>
            <span><span class="sn">${esc(sessionName(s))}</span><span class="small muted">${s.outdoor ? outdoorSummary(s) : `${mins ? `${mins} min · ` : ''}${s.entries.length} Übungen · ${sets} Sätze`}${(c => c ? ` · ca. ${fmtKcal(c)} kcal` : '')(kcalEnabled() && sessionKcal(s))}${(() => { const by = conns().filter(c => c.data?.kudos?.[s.id]); return by.length ? `<span class="kudo-badge">👍 ${esc(by.map(connName).join(', '))}</span>` : ''; })()}</span></span>
            <span class="thumbs">${s.entries.slice(0, 3).map(e => img(ex(e.exId))).join('')}</span>
          </button>`;
        }).join('')}</div>
      </div>`;
    }).join('')}`;
  bindTop();
  $('#outAdd').onclick = () => outdoorSheet();
  $$('[data-sid]').forEach(b => b.onclick = () => sessionSheet(b.dataset.sid));
}

function sessionSheet(id) {
  const s = db.sessions().find(x => x.id === id);
  if (!s) return;
  if (s.outdoor) return s.track ? trackDetailSheet(id) : outdoorSheet(id);
  const sets = s.entries.flatMap(e => e.sets.filter(isWork));
  const rests = sets.map(x => x.rest).filter(Boolean);
  const avgRest = rests.length ? rests.reduce((a, b) => a + b, 0) / rests.length : null;
  const mins = sessionMinutes(s);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between"><p class="eyebrow" style="margin:0">${fmtDateLong(s.date)}</p><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <h2 class="h-display h-xl" style="margin:6px 0 14px">${esc(sessionName(s))}</h2>
    <div class="stats" style="grid-template-columns:repeat(4,1fr)">
      <div class="stat"><div class="v">${mins ?? '–'}</div><div class="l">Minuten</div></div>
      <div class="stat"><div class="v">${sets.length}</div><div class="l">Sätze</div></div>
      <div class="stat"><div class="v">${(sessionVolume(s) / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })}</div><div class="l">Tonnen</div></div>
      <div class="stat"><div class="v">${avgRest ? fmtSec(avgRest) : '–'}</div><div class="l">Ø Pause min</div></div>
    </div>
    ${(c => c ? `<p class="kcal-line">${FLAME} ca. ${fmtKcal(c)} kcal verbrannt${profileReady() ? '' : ' · <button class="link-btn" data-kprof>genauer mit Körperdaten</button>'}</p>` : '')(kcalEnabled() && sessionKcal(s))}
    ${s.entries.map(e => {
      const exObj = ex(e.exId); if (!exObj) return '';
      const cardio = exObj.type === 'cardio';
      return `<div class="hist-ex">
        <div class="row" style="gap:10px;margin-bottom:6px">${img(exObj)}<b>${esc(exObj.name)}</b></div>
        ${(n => e.sets.filter(x => x.done).map(x => `<div class="hist-set ${x.warm ? 'warm' : ''}"><span class="muted">${x.warm ? 'A' : ++n}</span><span>${cardio ? `${x.min || 0} min${x.lvl ? ` · Stufe ${x.lvl}` : ''}` : `${fmtKg(x.w)} kg × ${x.r || 0}`}</span><span class="muted small">${x.warm ? 'Aufwärmen' : ''}${x.warm && x.rest ? ' · ' : ''}${x.rest ? `${fmtSec(x.rest)} min Pause davor` : ''}</span></div>`).join(''))(0)}
      </div>`;
    }).join('')}
    <button class="btn btn-block btn-danger section" id="sdel" style="background:transparent">Training löschen</button>`, body => {
    $('[data-kprof]', body)?.addEventListener('click', () => kcalProfileSheet(() => sessionSheet(id)));
    $('#sdel', body).onclick = () => {
      if (!confirm('Dieses Training endgültig löschen? Die Werte fehlen danach auch im Verlauf und bei den Empfehlungen.')) return;
      db.deleteSession(id); closeSheet(); toast('Training gelöscht'); renderFortschritt();
    };
  });
}

// ---------- Kalorien: Profil, Verbrauch beim Training, Aufnahme aus Mahlzeiten, Tagesbilanz ----------
// Verbrauch = Grundumsatz (Mifflin-St Jeor aus Geschlecht, Größe, Alter, Gewicht) × Alltag + Training.
// Training: MET-Wert × persönlicher Grundumsatz pro Stunde × Dauer (Garmin-Datei mit Kalorien hat Vorrang).
// Aufnahme: Schätzung aus den Beschreibungen der Mahlzeiten (Lebensmittel-Tabelle, Rezepte), jederzeit von Hand änderbar.
const FLAME = '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2.2-4.8.2 1.6 1 2.6 2 3.1C11 8.6 11 5.8 12 3z"/></svg>';
const kcalEnabled = () => db.setting('kcal') === true; // optional, standardmäßig aus
const kcalProfile = () => db.setting('kcalProfile') || {};
const profileReady = () => { const p = kcalProfile(); return !!(p.height && p.birthYear && p.sex); };
const fmtKcal = v => Math.round(v).toLocaleString('de-DE');
function weightOn(k) {
  const log = db.bodyLog().filter(x => Number(x.weight) > 0); if (!log.length) return null;
  const before = log.filter(x => keyOf(new Date(x.date)) <= k);
  return Number((before.length ? before[before.length - 1] : log[0]).weight);
}
const kgOn = k => weightOn(k) || (kcalProfile().sex === 'w' ? 65 : kcalProfile().sex === 'm' ? 80 : 72);
const bmrOn = k => bmr(kcalProfile(), kgOn(k));
function kcalGoal() {
  const p = kcalProfile(); if (p.goal && KCAL_GOALS[p.goal]) return p.goal;
  const g = db.plan()?.goal;
  return g === 'fettabbau' || g === 'definition' ? 'abnehmen' : g === 'muskelaufbau' || g === 'kraft' ? 'zunehmen' : 'halten';
}
const sessionActiveMin = s => s.outdoor ? Number(s.entries[0]?.sets?.[0]?.min) || 0 : sessionMinutes(s) || 0;
// Verbrannte kcal eines Trainings (brutto, wie Sportuhren sie anzeigen)
function sessionKcal(s) {
  const k = keyOf(new Date(s.date)); const B = bmrOn(k);
  if (s.outdoor) {
    if (s.track?.cal) return Math.round(s.track.cal);
    const set = s.entries[0]?.sets?.[0] || {}; const min = Number(set.min) || 0; if (!min) return null;
    return metKcal(outdoorMet(s.entries[0].exId, Number(set.km) || 0, min, s.track?.gain || 0), B, min);
  }
  let cardioMin = 0, kc = 0, sets = 0;
  for (const e of s.entries) {
    const o = ex(e.exId); if (!o) continue;
    if (o.type === 'cardio') { for (const x of e.sets) if (x.done && Number(x.min) > 0) { cardioMin += Number(x.min); kc += metKcal(machineMet(e.exId), B, Number(x.min)); } }
    else sets += e.sets.filter(x => x.done).length;
  }
  const mins = sessionMinutes(s);
  const strMin = mins ? Math.max(0, mins - cardioMin) : sets * 2.5; // ohne Zeit: ca. 2,5 min pro Satz
  if (sets && strMin) kc += metKcal(strengthMet(sets / strMin), B, strMin);
  return kc ? Math.round(kc) : null;
}
// Für die Tagesbilanz nur der Anteil über dem Grundumsatz (der steckt schon im Tagesbedarf)
const sessionNetKcal = s => { const kc = sessionKcal(s); if (!kc) return 0; return Math.max(0, kc - Math.round(bmrOn(keyOf(new Date(s.date))) / 24 * sessionActiveMin(s) / 60)); };
function dayNeed(k) {
  const p = kcalProfile(); const B = bmrOn(k);
  const pal = (PAL[p.pal] || PAL.sitzend).f;
  const sessions = db.sessions().filter(s => s.finished && keyOf(new Date(s.date)) === k);
  const sport = sessions.reduce((a, s) => a + sessionNetKcal(s), 0);
  const alltag = Math.round(B * (pal - 1));
  return { bmr: B, alltag, sport, total: B + alltag + sport, sessions, kg: kgOn(k), kgKnown: !!weightOn(k) };
}
// Mahlzeit: eigene Angabe gilt, solange der Text gleich bleibt; sonst Schätzung
function mealKcal(k, slot, text) {
  const t = String(text || '').trim(); if (!t) return { kcal: 0, empty: true };
  const o = db.diaryDay(k)[slot + 'Kcal'];
  if (o && o.t === t) return { kcal: o.v, manual: true };
  const est = estimateMeal(t, { recipes: allRecipes() });
  return { kcal: est.kcal, items: est.items, unknown: est.unknown, none: !est.items.some(i => i.kcal != null) };
}
const KCAL_SLOTS = () => [...MEALS, { k: 'snack', label: 'Snacks & Getränke', name: 'Snacks & Getränke' }];
const PROTEIN_KCAL = 120;
function dayIntake(k) {
  const e = db.diaryDay(k);
  const parts = KCAL_SLOTS().map(m => ({ m, ...mealKcal(k, m.k, e[m.k]) }));
  const shake = (e.supp || []).includes('protein') ? PROTEIN_KCAL : 0;
  return { total: parts.reduce((a, p) => a + (p.kcal || 0), 0) + shake, parts, shake, any: parts.some(p => !p.empty) || !!shake };
}
const kcalPillText = r => r.empty ? '' : r.manual ? `${fmtKcal(r.kcal)} kcal ✎` : r.none ? 'kcal eintragen' : `ca. ${fmtKcal(r.kcal)} kcal${r.unknown?.length ? ' · ?' : ''}`;

function kcalBoxInner(k) {
  const need = dayNeed(k), intake = dayIntake(k), goal = kcalGoal();
  const target = need.total + KCAL_GOALS[goal].delta;
  const diff = intake.total - need.total, left = target - intake.total;
  const pct = Math.min(100, target ? intake.total / target * 100 : 0);
  return `<div class="row between" style="align-items:flex-start"><p class="eyebrow" style="margin:0">Kalorien ${k === todayKey() ? 'heute' : ''}</p><button class="link-btn small" data-kinfo style="margin:0">So wird gerechnet</button></div>
    <div class="kcal-kv"><div><b>${fmtKcal(intake.total)}</b><span>gegessen</span></div><div><b>${fmtKcal(need.total)}</b><span>Verbrauch</span></div><div class="${left < 0 ? 'plus' : ''}"><b>${diff > 0 ? '+' : diff < 0 ? '−' : '±'}${fmtKcal(Math.abs(diff))}</b><span>Bilanz</span></div></div>
    <div class="kcal-bar"><i style="width:${pct}%" class="${left < 0 ? 'over' : ''}"></i></div>
    <p class="small muted" style="margin:6px 0 0">Ziel ${KCAL_GOALS[goal].label}: ca. ${fmtKcal(target)} kcal · ${left >= 0 ? `noch ca. ${fmtKcal(left)} frei` : `ca. ${fmtKcal(-left)} drüber`}</p>
    <p class="tiny-hint" style="margin-top:4px">Grundumsatz ${fmtKcal(need.bmr)} · Alltag ${fmtKcal(need.alltag)} · Sport ${fmtKcal(need.sport)}${intake.shake ? ` · inkl. Proteinshake ${PROTEIN_KCAL}` : ''}</p>
    ${profileReady() && need.kgKnown ? '' : `<button class="link-btn small lime" data-kprof style="margin-top:2px">${!profileReady() ? 'Geschlecht, Größe und Alter eintragen' : 'Gewicht unter Körperdaten eintragen'} – für genauere Werte</button>`}`;
}
function refreshKcal(k, root = document) {
  const box = $('#kcalBox', root); if (box) { box.innerHTML = kcalBoxInner(k); bindKcalBox(box, k); }
  const e = db.diaryDay(k);
  KCAL_SLOTS().forEach(m => { const el = $(`#kc_${m.k}`, root); if (el) { const t = kcalPillText(mealKcal(k, m.k, e[m.k])); el.textContent = t; el.hidden = !t; } });
}
function bindKcalBox(box, k) {
  $('[data-kinfo]', box)?.addEventListener('click', () => kcalInfoSheet(k));
  $('[data-kprof]', box)?.addEventListener('click', () => kcalProfileSheet(() => route()));
}

function mealKcalSheet(k, slot, after) {
  const m = KCAL_SLOTS().find(x => x.k === slot); const text = String(db.diaryDay(k)[slot] || '').trim();
  const est = estimateMeal(text, { recipes: allRecipes() }); const cur = mealKcal(k, slot, text);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:4px"><h2 class="h-display h-lg">${esc(m.name || m.label)}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="small muted" style="margin:0 0 12px">${esc(text)}</p>
    ${est.items.length ? `<div class="card li-card">${est.items.map(i => `<div class="kcal-item ${i.kcal == null ? 'unk' : ''}"><span>${esc(i.text)}${i.recipe ? ' <span class="small muted">(Rezept, pro Portion)</span>' : ''}${i.grams ? ` <span class="small muted">· ca. ${i.grams} ${i.food?.drink ? 'ml' : 'g'}</span>` : ''}</span><b>${i.kcal == null ? 'nicht erkannt' : `${fmtKcal(i.kcal)} kcal`}</b></div>`).join('')}
      <div class="kcal-item sum"><span>Schätzung</span><b>ca. ${fmtKcal(est.kcal)} kcal</b></div></div>` : ''}
    ${est.unknown.length ? `<p class="tiny-hint">Nicht erkannt: ${esc(est.unknown.join(', '))}. Trag die Gesamtmenge unten selbst ein oder schreib genauer, z. B. „2 Scheiben Vollkornbrot, 30 g Käse“.</p>` : '<p class="tiny-hint">Mengen helfen: „200 g Quark“, „2 Eier“, „1 Bier“. Ohne Menge rechnet die App mit einer üblichen Portion.</p>'}
    <div class="field section"><label for="kcIn">Kalorien selbst eintragen (optional)</label><input id="kcIn" class="input" inputmode="numeric" placeholder="${est.kcal ? `ca. ${est.kcal}` : 'z. B. 650'}" value="${cur.manual ? cur.kcal : ''}" autocomplete="off"></div>
    <div class="err" id="kcErr"></div>
    <button class="btn btn-lime btn-block" id="kcSave">Speichern</button>
    ${cur.manual ? '<button class="btn btn-ghost btn-block" id="kcReset" style="margin-top:8px">Wieder schätzen lassen</button>' : ''}`, body => {
    const write = v => { const e = { ...db.diaryDay(k) }; if (v == null) delete e[slot + 'Kcal']; else e[slot + 'Kcal'] = { v, t: text }; db.setDiaryDay(k, e); closeSheet(); after?.(); };
    $('#kcSave', body).onclick = () => {
      const raw = $('#kcIn', body).value.trim().replace(/\./g, '');
      if (!raw) return write(null);
      const v = Math.round(Number(raw.replace(',', '.')));
      if (!isFinite(v) || v < 0 || v > 10000) { $('#kcErr', body).textContent = 'Bitte eine Zahl zwischen 0 und 10.000 eintragen.'; return; }
      write(v); toast('Kalorien gespeichert');
    };
    $('#kcReset', body)?.addEventListener('click', () => write(null));
  });
}

function kcalProfileSheet(after) {
  const p = { sex: '', height: '', birthYear: '', pal: 'sitzend', ...kcalProfile() };
  let goal = kcalGoal();
  const w = weightOn(todayKey());
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:4px"><h2 class="h-display h-lg">Für Kalorien</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="small muted" style="margin:0 0 14px">Daraus berechnet die App deinen Grundumsatz und wie viel du beim Training verbrennst. Die Angaben bleiben privat und werden nicht geteilt.</p>
    <div class="field"><label>Geschlecht (für die Formel)</label><div class="seg" id="kpSex">${[['w', 'Weiblich'], ['m', 'Männlich'], ['x', 'Keine Angabe']].map(([v, l]) => `<button class="${(p.sex || '') === v ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div></div>
    <div class="od-grid"><label class="field"><span class="eyebrow">Größe (cm)</span><input id="kpH" class="input" inputmode="numeric" value="${esc(p.height || '')}" placeholder="175"></label><label class="field"><span class="eyebrow">Geburtsjahr</span><input id="kpY" class="input" inputmode="numeric" value="${esc(p.birthYear || '')}" placeholder="1990"></label></div>
    <p class="tiny-hint" style="margin-top:-4px">Gewicht: ${w ? `${fmtNum(w)} kg aus deinen Körperdaten` : 'noch keins eingetragen – unter Fortschritt → Körperdaten'}. Es wird für jeden Tag das damals aktuelle Gewicht genommen.</p>
    <div class="field section"><label>Alltag (ohne Sport)</label><div class="seg" id="kpPal">${Object.entries(PAL).map(([v, o]) => `<button class="${p.pal === v ? 'on' : ''}" data-v="${v}">${o.label}<span style="display:block;font-size:11px;opacity:.6;font-weight:500;line-height:1.1">${o.sub}</span></button>`).join('')}</div></div>
    <div class="field"><label>Ziel</label><div class="seg" id="kpGoal">${Object.entries(KCAL_GOALS).map(([v, o]) => `<button class="${goal === v ? 'on' : ''}" data-v="${v}">${o.label}<span style="display:block;font-size:11px;opacity:.6;font-weight:500;line-height:1.1">${o.delta ? `${o.delta > 0 ? '+' : '−'}${Math.abs(o.delta)} kcal/Tag` : '± 0'}</span></button>`).join('')}</div></div>
    <div class="err" id="kpErr"></div>
    <button class="btn btn-lime btn-block" id="kpSave">Speichern</button>`, body => {
    const seg = (id, fn) => $$(`#${id} button`, body).forEach(b => b.onclick = () => { fn(b.dataset.v); $$(`#${id} button`, body).forEach(x => x.classList.toggle('on', x === b)); });
    seg('kpSex', v => p.sex = v); seg('kpPal', v => p.pal = v); seg('kpGoal', v => goal = v);
    $('#kpSave', body).onclick = () => {
      const h = Number($('#kpH', body).value.trim()), y = Number($('#kpY', body).value.trim()), yNow = new Date().getFullYear();
      if ($('#kpH', body).value.trim() && (!(h >= 120 && h <= 230))) { $('#kpErr', body).textContent = 'Größe bitte in cm, z. B. 175.'; return; }
      if ($('#kpY', body).value.trim() && (!(y >= yNow - 100 && y <= yNow - 10))) { $('#kpErr', body).textContent = 'Bitte ein Geburtsjahr wie 1990 eintragen.'; return; }
      db.setSetting('kcalProfile', { ...(p.sex ? { sex: p.sex } : {}), ...(h ? { height: h } : {}), ...(y ? { birthYear: y } : {}), pal: p.pal, goal });
      closeSheet(); toast('Gespeichert'); after?.();
    };
  });
}

function kcalInfoSheet(k) {
  const need = dayNeed(k), p = kcalProfile(), pal = PAL[p.pal] || PAL.sitzend;
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:10px"><h2 class="h-display h-lg">So wird gerechnet</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <div class="card li-card">
      <div class="kcal-item"><span>Grundumsatz<span class="small muted" style="display:block">${need.kg} kg${need.kgKnown ? '' : ' (angenommen)'} · ${p.height ? `${p.height} cm` : '170 cm angenommen'} · ${p.birthYear ? `${new Date().getFullYear() - p.birthYear} Jahre` : '35 Jahre angenommen'}</span></span><b>${fmtKcal(need.bmr)}</b></div>
      <div class="kcal-item"><span>Alltag<span class="small muted" style="display:block">${pal.label} (Faktor ${String(pal.f).replace('.', ',')})</span></span><b>${fmtKcal(need.alltag)}</b></div>
      <div class="kcal-item"><span>Sport<span class="small muted" style="display:block">${need.sessions.length ? need.sessions.map(s => `${esc(sessionName(s))} ca. ${fmtKcal(sessionKcal(s) || 0)} kcal`).join(' · ') : 'kein Training'}</span></span><b>${fmtKcal(need.sport)}</b></div>
      <div class="kcal-item sum"><span>Verbrauch</span><b>${fmtKcal(need.total)}</b></div>
    </div>
    <div class="small muted section" style="line-height:1.55">
      <p style="margin:0 0 8px"><b>Grundumsatz</b>: Mifflin-St-Jeor-Formel aus Gewicht, Größe, Alter und Geschlecht.</p>
      <p style="margin:0 0 8px"><b>Training</b>: Ausdauer nach Tempo (Laufen, Gehen, Rad, Schwimmen) bzw. Gerät, Krafttraining nach Dauer und wie dicht die Sätze aufeinander folgen. Kommt eine Garmin-Datei mit Kalorien, zählt deren Wert. In der Bilanz zählt nur der Teil über dem Grundumsatz, der steckt ja schon im Tagesbedarf.</p>
      <p style="margin:0 0 8px"><b>Essen</b>: geschätzt aus deinen Beschreibungen mit üblichen Portionen. Rezepte aus deiner Sammlung werden aus den Zutaten berechnet. Tipp auf „ca. … kcal“ zeigt, was erkannt wurde, und dort kannst du den Wert selbst eintragen.</p>
      <p style="margin:0">Alles sind Richtwerte mit ±10–20 % Ungenauigkeit. Aussagekräftig ist der Trend über mehrere Tage zusammen mit dem Gewicht.</p>
    </div>
    <button class="btn btn-ghost btn-block section" id="kiProf">Körperdaten für Kalorien bearbeiten</button>`, body => {
    $('#kiProf', body).onclick = () => kcalProfileSheet(() => route());
  });
}

// Home „Diese Woche“: Tag antippen → Trainings dieses Tages
function weekDaySheet(k) {
  const list = db.sessions().filter(s => s.finished && keyOf(new Date(s.date)) === k).sort((a, b) => new Date(a.date) - new Date(b.date));
  const planned = k >= todayKey() ? trainItemsOf(k).filter(x => !x.skip && !trainDone(x)) : [];
  const kon = kcalEnabled();
  const kc = kon ? list.reduce((a, s) => a + (sessionKcal(s) || 0), 0) : 0, mins = list.reduce((a, s) => a + sessionActiveMin(s), 0);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:4px"><h2 class="h-display h-lg">${esc(dayLabel(k))}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="small muted" style="margin:0 0 12px">${list.length ? `${list.length} ${list.length === 1 ? 'Training' : 'Trainings'}${mins ? ` · ${mins} min` : ''}${kc ? ` · ca. ${fmtKcal(kc)} kcal` : ''}` : k > todayKey() ? 'Noch nichts erledigt' : 'Kein Training an diesem Tag'}</p>
    ${list.length ? `<div class="stack">${list.map(s => { const m = sessionActiveMin(s), c = kon && sessionKcal(s); return `<button class="session-card" data-sid="${s.id}">
      <span class="cal"><span>${fmtTime(s.date)}</span><b style="font-size:13px">Uhr</b></span>
      <span><span class="sn">${esc(sessionName(s))}</span><span class="small muted">${s.outdoor ? outdoorSummary(s) : `${m ? `${m} min · ` : ''}${s.entries.length} Übungen`}${c ? ` · ca. ${fmtKcal(c)} kcal` : ''}</span></span>
      <span class="thumbs">${s.entries.slice(0, 3).map(e => img(ex(e.exId))).join('')}</span></button>`; }).join('')}</div>` : ''}
    ${planned.length ? `<p class="eyebrow section">Geplant</p><div class="stack">${planned.map(x => { const i = trainItemInfo(x); return `<div class="card row between"><div><b>${esc(i.title)}</b><span class="small muted" style="display:block">${esc(i.sub || '')}</span></div></div>`; }).join('')}</div>` : ''}
    ${!list.length && !planned.length ? `<div class="info-box">${k > todayKey() ? 'Für diesen Tag ist nichts geplant.' : 'Ruhetag – Erholung gehört dazu.'}</div>` : ''}`, body => {
    $$('[data-sid]', body).forEach(b => b.onclick = () => sessionSheet(b.dataset.sid));
  });
}

// ---------- Tagebuch: Zyklus, Essen, Beschwerden ----------
let diaryTab = 'zyklus', calMonth = null, exportMonths = 3;
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const fmtKey = k => fmtDate(parseKey(k));
const PHASE_HINT = {
  'Menstruation': 'Viele fühlen sich jetzt weniger belastbar – lockeres Training ist völlig in Ordnung.',
  'Follikelphase': 'Energie steigt oft an – gute Zeit für intensive Einheiten.',
  'Fruchtbare Tage': 'Rund um den Eisprung ist die Kraft bei vielen am höchsten.',
  'Lutealphase': 'Gegen Ende können Müdigkeit und Heißhunger zunehmen – auf ausreichend Schlaf achten.',
};

function cycleSummaryHtml(info, compact = false) {
  const today = todayKey();
  if (!info.hasData) return `<p class="muted" style="margin:0">Trag den ersten Tag deiner nächsten Periode ein. Ab dann schätzt die App deinen Zyklus und lernt mit jedem weiteren Zyklus dazu.</p>`;
  const st = dayStatus(info, db.diary(), today);
  const f = info.currentFertile;
  const fertileNow = f && diffDays(f.from, today) >= 0 && diffDays(today, f.to) >= 0;
  const nextTxt = info.late
    ? `Periode laut Schätzung <b>${info.late} ${info.late === 1 ? 'Tag' : 'Tage'} überfällig</b>`
    : `Nächste Periode in <b>ca. ${info.daysUntil} ${info.daysUntil === 1 ? 'Tag' : 'Tagen'}</b> · ${fmtKey(addDays(info.nextStart, -info.range))} – ${fmtKey(addDays(info.nextStart, info.range))}`;
  return `<div class="row between" style="align-items:flex-start"><div><p class="eyebrow">${esc(st.phase || '')}</p><div class="h-display h-xl">Zyklustag ${info.cycleDay}</div></div>${st.flow ? `<span class="tag" style="background:rgba(210,122,98,.18);color:var(--hot)">Periode · ${FLOW[st.flow]}</span>` : ''}</div>
    <div class="cycle-facts">
      <div><span class="rdot" style="background:var(--hot)"></span>${nextTxt}</div>
      ${f ? `<div><span class="rdot" style="background:var(--ok)"></span>${fertileNow ? '<b>Heute fruchtbar</b> · bis ' + fmtKey(f.to) : `Fruchtbare Tage: <b>${fmtKey(f.from)} – ${fmtKey(f.to)}</b>`}</div>` : ''}
      ${compact ? '' : `<div class="muted small">${info.used ? `Gelernt aus ${info.used} ${info.used === 1 ? 'Zyklus' : 'Zyklen'} · Ø ${info.avgLen} Tage · Periode Ø ${info.avgPeriod} Tage` : `Noch Standardwerte (28 Tage) – wird mit jedem Zyklus genauer`}</div>`}
    </div>
    ${!compact && st.phase ? `<p class="small muted" style="margin:10px 0 0">${PHASE_HINT[st.phase]}</p>` : ''}`;
}

// Home-Karte: rund um die (erwartete) Periode lässt sie sich mit einem Tipp eintragen
function cycleHomeCard() {
  const diary = db.diary(); const info = cycleInfo(diary); const k = todayKey();
  const flow = diary[k]?.period || '';
  const yFlow = diary[addDays(k, -1)]?.period;
  const st = info.hasData ? dayStatus(info, diary, k) : {};
  const quick = !info.hasData || flow || yFlow || st.predictedPeriod || info.late || (info.daysUntil != null && info.daysUntil <= 3);
  const opts = [['', flow || !yFlow ? 'Keine' : 'Vorbei'], ...Object.entries(FLOW)];
  return `<div class="section"><div class="section-head"><h2 class="h-display h-md">Zyklus</h2><a class="small muted" href="#/tagebuch">Kalender ›</a></div>
    <div class="card">
      <button class="plain-btn" data-day="${k}">${cycleSummaryHtml(info, true)}</button>
      ${quick ? `<div class="flow-quick"><p class="eyebrow" style="margin:0 0 6px">Periode heute</p><div class="seg flow-seg">${opts.map(([v, l]) => `<button class="${v && flow === v ? 'on' : ''}" data-qf="${v}">${l}</button>`).join('')}</div></div>` : ''}
      <button class="small lime link-btn" style="margin-top:10px" data-day="${k}">${ICON.edit} ${quick ? 'Beschwerden & Details' : 'Heute eintragen'}</button>
    </div></div>`;
}

function renderTagebuch() {
  const diary = db.diary();
  const info = cycleInfo(diary);
  const seg = `<div class="seg" id="dtab" style="margin-bottom:14px">${[['zyklus', 'Kalender'], ['auswertung', 'Auswertung'], ['export', 'Export']].map(([k, l]) => `<button class="${diaryTab === k ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (diaryTab === 'zyklus') body = diaryCycleView(diary, info);
  else if (diaryTab === 'auswertung') body = cycleAnalysisView(diary, info);
  else body = diaryExportView(diary);
  view.innerHTML = `${topBar('Zyklus', fmtDateLong(new Date()))}${seg}${body}`;
  bindTop();
  $$('#dtab button').forEach(b => b.onclick = () => { diaryTab = b.dataset.v; renderTagebuch(); });
  $$('[data-day]').forEach(b => b.onclick = () => diaryDaySheet(b.dataset.day));
  $('#calPrev')?.addEventListener('click', () => { calMonth.setMonth(calMonth.getMonth() - 1); renderTagebuch(); });
  $('#calNext')?.addEventListener('click', () => { calMonth.setMonth(calMonth.getMonth() + 1); renderTagebuch(); });
  bindExport(renderTagebuch);
}

function bindExport(rerender) {
  $$('[data-range]').forEach(b => b.onclick = () => { exportMonths = Number(b.dataset.range); rerender(); });
  $('#xlsx')?.addEventListener('click', e => runExport(e.currentTarget, 'xlsx'));
  $('#pdf')?.addEventListener('click', e => runExport(e.currentTarget, 'pdf'));
  $('#docpdf')?.addEventListener('click', e => runExport(e.currentTarget, 'doc'));
}

// ---------- Essen (eigener Reiter) ----------
// Ohne eigene Einstellung folgt "Essen" dem Zyklus-Schalter (so bleibt es für bisherige Nutzerinnen sichtbar)
function mealsEnabled() { const v = db.setting('meals'); return v === undefined ? !!db.setting('diary') : !!v; }

function mealHomeCard() {
  const d = normDay(db.diaryDay(todayKey()));
  const h = new Date().getHours();
  const now = h < 11 ? 'breakfast' : h < 16 ? 'lunch' : 'dinner';
  // Ziel für "Mahlzeit eintragen": die aktuelle bzw. nächste offene Mahlzeit
  const order = MEALS.map(m => m.k); const from = order.indexOf(now);
  const target = [...order.slice(from), ...order.slice(0, from)].find(k => !d.meals[k].text) || now;
  const done = MEALS.filter(m => d.meals[m.k].text).length;
  const it = kcalEnabled() ? dayIntake(todayKey()) : { any: false }, nd = it.any ? dayNeed(todayKey()) : null;
  return `<div class="section"><div class="section-head"><h2 class="h-display h-md">Essen</h2><a class="small muted" href="#/essen" data-meal-go="">Verlauf ›</a></div>
    <div class="card meal-home">
      ${it.any ? `<div class="meal-kcal-home"><span>${FLAME} ca. <b>${fmtKcal(it.total)}</b> von ${fmtKcal(nd.total + KCAL_GOALS[kcalGoal()].delta)} kcal</span><span class="kcal-bar"><i style="width:${Math.min(100, it.total / Math.max(1, nd.total + KCAL_GOALS[kcalGoal()].delta) * 100)}%"></i></span></div>` : ''}
      ${MEALS.map(m => { const x = d.meals[m.k]; return `<button class="meal-home-row ${m.k === now ? 'now' : ''}" data-meal-go="${m.k}"><span class="meal-lbl">${m.label}</span><span class="ellipsis ${x.text ? '' : 'muted'}">${x.text ? esc(x.text) : 'noch offen'}</span>${x.tags.length ? `<b style="color:var(--hot)">${x.tags.length}</b>` : x.text ? '<b class="lime">✓</b>' : '<b></b>'}</button>`; }).join('')}
      <div style="margin-top:10px" id="homeSymp">${symptomsHtml(todayKey())}</div>
      <div style="margin-top:10px" id="homeSupp">${suppHtml(todayKey())}</div>
      <button class="small lime link-btn" style="margin-top:10px" data-meal-go="${done === 3 ? '' : target}">${ICON.edit} ${done === 3 ? 'Heute ansehen' : `${MEALS.find(m => m.k === target).label} eintragen`}</button>
    </div></div>`;
}
// Nahrungsergänzung: pro Tag einfach abhaken (gespeichert als supp: ['protein', 'kreatin'])
const SUPPS = [{ k: 'protein', label: 'Proteinshake' }, { k: 'kreatin', label: 'Kreatin' }];
const suppOf = k => db.diaryDay(k).supp || [];
function suppStreak(id, k) {
  let n = 0, d = k;
  if (!suppOf(d).includes(id)) d = addDays(d, -1); // heute noch offen → Serie bis gestern zählen
  while (suppOf(d).includes(id)) { n++; d = addDays(d, -1); }
  return n;
}
function suppHtml(k) {
  const on = suppOf(k);
  return `<div class="supp-row" data-supp-day="${k}">${SUPPS.map(s => {
    const has = on.includes(s.k); const st = suppStreak(s.k, k);
    return `<button class="supp-btn ${has ? 'on' : ''}" data-supp="${s.k}" aria-pressed="${has}"><span class="supp-ic">${ICON.check}</span><span><b>${s.label}</b><span class="small muted supp-sub">${st > 1 ? `${st} Tage in Folge` : has ? 'erledigt' : 'antippen'}</span></span></button>`;
  }).join('')}</div>`;
}
function bindSupp(root, after) {
  $$('[data-supp]', root).forEach(b => b.onclick = () => {
    const row = b.closest('[data-supp-day]'); const k = row.dataset.suppDay; const id = b.dataset.supp;
    const e = { ...db.diaryDay(k) }; const set = new Set(e.supp || []);
    set.has(id) ? set.delete(id) : set.add(id);
    e.supp = [...set]; if (!e.supp.length) delete e.supp;
    db.setDiaryDay(k, e);
    navigator.vibrate?.(15);
    row.outerHTML = suppHtml(k);
    bindSupp(root, after); after?.();
  });
}

let mealTab = 'tag', mealDay = null, mealSaveTimer = null, mealFocus = null;
const dayLabel = k => { const t = todayKey(); return k === t ? 'Heute' : k === addDays(t, -1) ? 'Gestern' : fmtDateLong(parseKey(k)); };

function mealCardHtml(m, x, k) {
  // Ältere Einträge hatten Beschwerden direkt an der Mahlzeit – die bleiben sichtbar
  const old = [x.tags.join(', '), x.note].filter(Boolean).join(' – ');
  const showK = k && kcalEnabled();
  const pill = showK ? kcalPillText(mealKcal(k, m.k, x.text)) : '';
  return `<div class="card diary-card" data-meal="${m.k}">
    <div class="row between"><label class="diary-h" for="m_${m.k}">${m.label}</label>${showK ? `<button class="kcal-pill" id="kc_${m.k}" data-kcal="${m.k}" ${pill ? '' : 'hidden'}>${esc(pill)}</button>` : ''}</div>
    <textarea id="m_${m.k}" class="input textarea" rows="2" placeholder="${m.hint}">${esc(x.text)}</textarea>
    <div class="sugg" id="sg_${m.k}"></div>
    ${old ? `<p class="small" style="margin:8px 0 0;color:var(--hot)">» ${esc(old)}</p>` : ''}
  </div>`;
}

// ---------- Beschwerden nach dem Essen: eintragen, wenn sie auftreten (mit Uhrzeit) ----------
const hmNow = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function symptomsHtml(k) {
  const diary = db.diary(); const list = normDay(diary[k]).symptoms;
  return `<div class="card symp-card">
    <div class="row between"><div><b>Beschwerden</b><span class="small muted" style="display:block">${list.length ? `${list.length} eingetragen` : 'eintragen, sobald etwas auftritt'}</span></div>
      <button class="btn btn-sm btn-lime" data-symp-add="${k}">${ICON.plus} Beschwerde</button></div>
    ${list.length ? `<div class="symp-list">${list.map(s => { const ml = symptomMeal(diary, k, s.at); return `<button class="symp-row" data-symp="${esc(s.id)}" data-symp-day="${k}">
      <span class="symp-time">${symptomTime(s.at)}</span>
      <span class="symp-txt"><b>${esc((s.tags || []).join(', ') || 'Beschwerde')}</b>${s.note ? `<span class="small muted">${esc(s.note)}</span>` : ''}${ml ? `<span class="small muted">vermutlich nach: ${ml.name}${ml.key !== k ? ' (Vortag)' : ''}</span>` : ''}</span></button>`; }).join('')}</div>` : ''}
  </div>`;
}
function bindSymptoms(root, after) {
  $$('[data-symp-add]', root).forEach(b => b.onclick = () => symptomSheet(b.dataset.sympAdd, null, after));
  $$('[data-symp]', root).forEach(b => b.onclick = () => symptomSheet(b.dataset.sympDay, b.dataset.symp, after));
}
function symptomSheet(k, id, after) {
  const orig = id ? (db.diaryDay(k).symptoms || []).find(s => s.id === id) : null;
  const tags = new Set(orig?.tags || []);
  const isToday = k === todayKey();
  const time = orig ? symptomTime(orig.at) : isToday ? hmNow() : '12:00';
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:6px"><h2 class="h-display h-lg">${orig ? 'Beschwerde' : 'Was ist los?'}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="small muted" style="margin:0 0 12px">${isToday && !orig ? 'Die Uhrzeit wird automatisch notiert.' : dayLabel(k)}</p>
    <div class="tag-pick">${MEAL_COMPLAINTS.map(t => `<button class="mus-chip ${tags.has(t) ? 'on' : ''}" data-st="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="body-when section" style="margin-top:14px">
      <div class="field"><label for="spNote">Notiz</label><input id="spNote" class="input" maxlength="200" placeholder="z. B. stark, nach dem Kaffee" value="${esc(orig?.note || '')}" autocomplete="off"></div>
      <div class="field"><label for="spTime">Uhrzeit</label><input id="spTime" class="input" type="time" value="${time}"></div>
    </div>
    <div class="err" id="spErr"></div>
    <button class="btn btn-lime btn-block" id="spSave">Speichern</button>
    ${orig ? '<button class="btn btn-block btn-danger" id="spDel" style="background:transparent;margin-top:8px">Löschen</button>' : ''}`, body => {
    $$('[data-st]', body).forEach(b => b.onclick = () => { const t = b.dataset.st; tags.has(t) ? tags.delete(t) : tags.add(t); b.classList.toggle('on', tags.has(t)); $('#spErr', body).textContent = ''; });
    const write = list => { const e = { ...db.diaryDay(k) }; e.symptoms = list; if (!list.length) delete e.symptoms; db.setDiaryDay(k, e); closeSheet(); after?.(); };
    $('#spSave', body).onclick = () => {
      const note = $('#spNote', body).value.trim();
      if (!tags.size && !note) { $('#spErr', body).textContent = 'Wähle mindestens eine Beschwerde oder schreib eine Notiz.'; return; }
      const t = /^\d{2}:\d{2}$/.test($('#spTime', body).value) ? $('#spTime', body).value : time;
      // Bei neuen Einträgen von heute gilt der genaue Zeitpunkt, außer die Uhrzeit wurde geändert
      const at = !orig && isToday && t === time ? new Date().toISOString() : new Date(`${k}T${t}:00`).toISOString();
      const entry = { id: orig?.id || db.uid(), at, tags: [...tags], ...(note ? { note } : {}) };
      const list = (db.diaryDay(k).symptoms || []).filter(s => s.id !== entry.id);
      write([...list, entry]);
      navigator.vibrate?.(15); toast(`Notiert um ${symptomTime(at)} Uhr`);
    };
    $('#spDel', body)?.addEventListener('click', () => { if (confirm('Diese Beschwerde löschen?')) write((db.diaryDay(k).symptoms || []).filter(s => s.id !== id)); });
  });
}

// Speichert die Mahlzeiten eines Tages; Zyklus-Angaben und Beschwerden des Tages bleiben unberührt
function bindMealCards(root, k) {
  const status = $('#mealStatus');
  const save = () => {
    clearTimeout(mealSaveTimer); mealSaveTimer = null;
    const e = { ...db.diaryDay(k) };
    for (const m of MEALS) e[m.k] = $(`#m_${m.k}`, root).value;
    const sn = $('#m_snack', root); if (sn) { if (sn.value.trim()) e.snack = sn.value; else delete e.snack; }
    db.setDiaryDay(k, e);
    refreshKcal(k);
    if (status) { status.textContent = 'Gespeichert'; status.classList.add('ok'); }
  };
  const later = () => { if (status) { status.textContent = 'Speichert …'; status.classList.remove('ok'); } clearTimeout(mealSaveTimer); mealSaveTimer = setTimeout(save, 600); };
  $$('textarea, input', root).forEach(el => { el.addEventListener('input', later); el.addEventListener('blur', () => mealSaveTimer && save()); });
  // Schnelleingabe: häufige Gerichte und "wie gestern" als Vorschlag
  const all = db.diary(); const yday = all[addDays(k, -1)] || {};
  const drawSugg = (slot, show) => {
    const ta = $(`#m_${slot}`, root); const box = $(`#sg_${slot}`, root); const v = ta.value.trim();
    if (!show && v) { box.innerHTML = ''; return; }
    const y = String(yday[slot] || '').trim();
    const list = mealSuggestions(all, slot, ta.value, k).filter(t => v || t !== y);
    box.innerHTML = [...(y && !v ? [`<button class="sugg-chip y" data-sv="${esc(y)}">↺ wie gestern</button>`] : []), ...list.map(t => `<button class="sugg-chip" data-sv="${esc(t)}">${esc(t)}</button>`)].join('');
    $$('[data-sv]', box).forEach(b => {
      b.onmousedown = ev => ev.preventDefault();
      b.onclick = () => {
        const t = b.dataset.sv; const cur = ta.value; const parts = cur.split(',');
        if (parts.length > 1) ta.value = `${parts.slice(0, -1).join(',').trim()}, ${t}`;
        else if (cur.trim() && t.toLowerCase().includes(cur.trim().toLowerCase())) ta.value = t;
        else ta.value = cur.trim() ? `${cur.trim()}, ${t}` : t;
        save(); drawSugg(slot, false);
      };
    });
  };
  MEALS.forEach(m => {
    const ta = $(`#m_${m.k}`, root); drawSugg(m.k, false);
    ta.addEventListener('input', () => drawSugg(m.k, true));
    ta.addEventListener('focus', () => drawSugg(m.k, true));
    ta.addEventListener('blur', () => setTimeout(() => drawSugg(m.k, false), 150));
  });
  return save;
}

function renderEssen() {
  if (mealSaveTimer) { clearTimeout(mealSaveTimer); mealSaveTimer = null; }
  const diary = db.diary();
  const seg = `<div class="seg" id="mtab" style="margin-bottom:14px">${[['tag', 'Tag'], ['auswertung', 'Auswertung'], ['export', 'Export']].map(([k, l]) => `<button class="${mealTab === k ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (mealTab === 'tag') body = mealDayView(diary);
  else if (mealTab === 'auswertung') body = mealAnalysisView(diary, cycleInfo(diary));
  else body = diaryExportView(diary);
  view.innerHTML = `${topBar('Essen', fmtDateLong(new Date()))}${seg}${body}`;
  bindTop();
  let flush = null;
  if (mealTab === 'tag') {
    const k = mealDay || todayKey();
    flush = bindMealCards($('#mealCards'), k);
    bindSupp($('#suppBox'), () => refreshKcal(k));
    if ($('#kcalBox')) bindKcalBox($('#kcalBox'), k);
    $('#mealCards').addEventListener('click', ev => { const b = ev.target.closest('[data-kcal]'); if (!b) return; flush(); mealKcalSheet(k, b.dataset.kcal, renderEssen); });
    bindSymptoms($('#sympBox'), () => { flush(); renderEssen(); });
    if (mealFocus) {
      const ta = $(`#m_${mealFocus}`); mealFocus = null;
      if (ta) requestAnimationFrame(() => { ta.closest('.diary-card').scrollIntoView({ block: 'center' }); ta.focus({ preventScroll: true }); ta.closest('.diary-card').classList.add('flash'); });
    }
    $('#mPrev').onclick = () => { flush(); mealDay = addDays(k, -1); renderEssen(); };
    $('#mNext').onclick = () => { if (k < todayKey()) { flush(); mealDay = addDays(k, 1); renderEssen(); } };
    $$('[data-mday]').forEach(b => b.onclick = () => { flush(); mealDay = b.dataset.mday; renderEssen(); window.scrollTo(0, 0); });
  }
  $$('#mtab button').forEach(b => b.onclick = () => { flush?.(); mealTab = b.dataset.v; renderEssen(); });
  bindExport(renderEssen);
}

function mealDayView(diary) {
  const today = todayKey(); const k = mealDay || today;
  const d = normDay(diary[k]);
  const st = db.setting('diary') ? dayStatus(cycleInfo(diary), diary, k) : {};
  const recent = Object.keys(diary).filter(x => x !== k && x <= today && (MEALS.some(m => diary[x][m.k]) || (diary[x].supp || []).length || (diary[x].symptoms || []).length)).sort().reverse().slice(0, 10);
  const suppTxt = x => (diary[x].supp || []).map(id => SUPPS.find(s => s.k === id)?.label).filter(Boolean).join(' · ');
  return `<div class="card row between" style="padding:10px 12px">
      <button class="icon-btn" id="mPrev" aria-label="Vortag">${ICON.back}</button>
      <div style="text-align:center"><div class="h-display h-md">${dayLabel(k)}</div><div class="small muted">${[k === today || k === addDays(today, -1) ? fmtDate(parseKey(k)) : '', st.cycleDay ? `Zyklustag ${st.cycleDay}` : ''].filter(Boolean).join(' · ')}</div></div>
      <button class="icon-btn" id="mNext" aria-label="Nächster Tag" style="transform:scaleX(-1)" ${k >= today ? 'disabled' : ''}>${ICON.back}</button>
    </div>
    ${kcalEnabled() ? `<div class="card kcal-card section" id="kcalBox">${kcalBoxInner(k)}</div>` : ''}
    <div class="section" id="suppBox">${suppHtml(k)}</div>
    <div class="stack section" id="mealCards">${MEALS.map(m => mealCardHtml(m, d.meals[m.k], k)).join('')}
      ${!kcalEnabled() ? '' : mealCardHtml({ k: 'snack', label: 'Snacks & Getränke', hint: 'z. B. Apfel, 1 Cappuccino, 2 Bier' }, { text: diary[k]?.snack || '', tags: [], note: '' }, k)}</div>
    <div class="section" id="sympBox">${symptomsHtml(k)}</div>
    <p class="tiny-hint" style="text-align:center"><span id="mealStatus" class="save-status">Wird automatisch gespeichert</span></p>
    ${recent.length ? `<div class="section"><div class="section-head"><h2 class="h-display h-md">Letzte Tage</h2></div>
      <div class="stack">${recent.map(x => { const n = normDay(diary[x]); const comp = MEALS.reduce((a, m) => a + n.meals[m.k].tags.length, 0) + n.symptoms.reduce((a, s) => a + Math.max(1, (s.tags || []).length), 0);
        return `<button class="card meal-day-row" data-mday="${x}"><div class="row between"><b class="small">${dayLabel(x)}</b>${comp ? `<span class="small" style="color:var(--hot)">${comp} ${comp === 1 ? 'Beschwerde' : 'Beschwerden'}</span>` : ''}</div>
          ${suppTxt(x) ? `<div class="small lime">✓ ${esc(suppTxt(x))}</div>` : ''}
          ${n.symptoms.length ? `<div class="small ellipsis" style="color:var(--hot)">» ${esc(n.symptoms.map(s => `${symptomTime(s.at)} ${(s.tags || []).join(', ') || s.note || ''}`.trim()).join(' · '))}</div>` : ''}
          ${MEALS.map(m => n.meals[m.k].text ? `<div class="small muted ellipsis"><span class="meal-lbl">${m.label}</span> ${esc(n.meals[m.k].text)}${n.meals[m.k].tags.length ? ` <span style="color:var(--hot)">» ${esc(n.meals[m.k].tags.join(', '))}</span>` : ''}</div>` : '').join('')}</button>`; }).join('')}</div></div>` : ''}`;
}
function diaryCycleView(diary, info) {
  if (!calMonth) { calMonth = new Date(); calMonth.setDate(1); }
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  const first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, daysIn = new Date(y, m + 1, 0).getDate();
  const today = todayKey();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<span></span>');
  for (let d = 1; d <= daysIn; d++) {
    const k = keyOf(new Date(y, m, d)); const st = dayStatus(info, diary, k); const e = diary[k] || {};
    const has = hasEntry(e);
    const cls = [st.flow ? `flow ${st.flow}` : '', st.predictedPeriod ? 'pred' : '', st.fertile && !st.flow ? 'fertile' : '', st.ovulation && !st.flow ? 'ovu' : '', k === today ? 'today' : '', diffDays(today, k) > 0 ? 'future' : ''].join(' ');
    cells.push(`<button class="cal-day ${cls}" data-day="${k}" aria-label="${fmtKey(k)}${st.flow ? ', Periode' : ''}"><span>${d}</span>${has ? '<i></i>' : ''}</button>`);
  }
  return `<div class="card">${cycleSummaryHtml(info)}</div>
    <button class="btn btn-lime btn-block section" data-day="${today}" style="margin-top:12px">${ICON.edit} Heute eintragen</button>
    <div class="card section">
      <div class="row between" style="margin-bottom:10px"><button class="icon-btn" id="calPrev" aria-label="Vorheriger Monat">${ICON.back}</button><b class="h-display h-md">${MONTHS[m]} ${y}</b><button class="icon-btn" id="calNext" aria-label="Nächster Monat" style="transform:scaleX(-1)">${ICON.back}</button></div>
      <div class="cal-grid cal-head">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(d => `<span>${d}</span>`).join('')}</div>
      <div class="cal-grid">${cells.join('')}</div>
      <div class="cal-legend"><span><i class="lg flow mittel"></i>Periode</span><span><i class="lg pred"></i>erwartet</span><span><i class="lg fertile"></i>fruchtbar</span><span><i class="lg ovu"></i>Eisprung</span><span><i class="lg dot"></i>Eintrag</span></div>
    </div>
    <p class="tiny-hint">Tag antippen zum Eintragen. Fruchtbare Tage und Eisprung sind Schätzungen aus deinem bisherigen Zyklus (Eisprung ca. 14 Tage vor der nächsten Periode). Sie sind <b>keine Verhütungsmethode</b>.</p>`;
}

function cycleAnalysisView(diary, info) {
  const a = analyze(diary, info);
  if (!info.hasData && !Object.keys(a.cycleCount).length) return `<div class="hero hero-rest"><span class="tag">Auswertung</span><h2 class="h-display h-xl" style="margin:14px 0 8px">Erst sammeln,<br>dann sehen.</h2><p class="muted" style="margin:0">Sobald ein paar Perioden eingetragen sind, siehst du hier Zykluslängen und welche Beschwerden in welcher Phase auftreten.</p></div>`;
  const phaseShort = { 'Menstruation': 'Periode', 'Follikelphase': 'Follikel', 'Fruchtbare Tage': 'Fruchtbar', 'Lutealphase': 'Luteal' };
  const tags = Object.entries(a.tagDays).sort((x, y) => y[1] - x[1]);
  return `
    <div class="card"><p class="eyebrow">Zyklus</p>
      <div class="kv" style="margin-top:4px"><div><b>${info.avgLen}</b><span>Ø Tage</span></div><div><b>${info.avgPeriod}</b><span>Ø Periode</span></div><div><b>${info.used}</b><span>Zyklen</span></div></div>
      ${info.cycles.length ? `<div class="section" style="margin-top:14px">${info.cycles.slice(-6).reverse().map(c => `<div class="pr-row" style="grid-template-columns:1fr auto auto;gap:14px"><span class="small">ab ${fmtKey(c.start)}</span><span class="small muted">${c.periodLen} Tage Periode</span><b class="small">${c.length} Tage</b></div>`).join('')}</div>` : ''}
    </div>
    ${trainingPhaseCard(diary, info)}
    ${Object.keys(a.cycleCount).length ? `<div class="card section"><p class="eyebrow">Zyklus-Beschwerden</p>${hbars(a.cycleCount)}</div>` : ''}
    ${tags.length ? `<div class="card section"><p class="eyebrow">Beschwerden nach Zyklusphase</p>
      <div class="phase-table"><span></span>${PHASES.map(p => `<span class="ph">${phaseShort[p]}</span>`).join('')}
      ${tags.map(([t, n]) => `<span class="pt">${esc(t)}</span>${PHASES.map(p => { const v = a.byPhase[t][p]; return `<span class="pc" style="background:rgba(210,122,98,${(v / n * 0.7).toFixed(2)})">${v || ''}</span>`; }).join('')}`).join('')}</div>
      <p class="tiny-hint">Zahl = Tage mit dieser Beschwerde in der Phase, inklusive Beschwerden nach dem Essen. Je dunkler, desto häufiger.</p></div>` : ''}`;
}

function hbars(obj) {
  const e = Object.entries(obj).sort((x, y) => y[1] - x[1]); const max = Math.max(1, ...e.map(t => t[1]));
  return e.map(([t, n]) => `<div class="hbar"><span>${esc(t)}</span><i style="width:${n / max * 100}%"></i><b>${n}</b></div>`).join('');
}

function mealAnalysisView(diary, info) {
  const a = analyze(diary, info);
  if (!a.mealsTotal) return `<div class="hero hero-rest"><span class="tag">Auswertung</span><h2 class="h-display h-xl" style="margin:14px 0 8px">Erst sammeln,<br>dann sehen.</h2><p class="muted" style="margin:0">Trag ein paar Tage lang ein, was du isst und welche Beschwerden danach auftreten. Dann zeigt die App, nach welchen Lebensmitteln es dir auffällig oft schlechter geht.</p></div>`;
  const mealTagList = Object.keys(a.mealCount).sort((x, y) => a.mealCount[y] - a.mealCount[x]);
  return `
    <div class="card"><p class="eyebrow">Lebensmittel & Beschwerden</p>
      ${a.foods.length ? a.foods.map(f => `<div class="food-hit"><b>${esc(f.complaint)}</b> <span class="muted small">nach ${f.meals} Mahlzeiten · sonst ${Math.round(f.base * 100)} %</span>
          ${f.hits.map(h => `<div class="food-row"><span>${esc(h.w)}</span><i><u style="width:${Math.round(h.rate * 100)}%"></u></i><b>${h.c} von ${h.n}</b></div>`).join('')}</div>`).join('')
        : `<p class="small muted" style="margin:0">${a.mealsTotal < 7 ? `Ab etwa 7 eingetragenen Mahlzeiten sucht die App nach Lebensmitteln, nach denen eine Beschwerde auffällig oft auftritt (bisher ${a.mealsTotal}).` : 'Bisher keine auffälligen Lebensmittel. Trag Beschwerden ein, sobald sie auftreten – die App ordnet sie der letzten Mahlzeit davor zu.'}</p>`}
      <p class="tiny-hint">Zuordnung nach Uhrzeit: vor 7 Uhr → Abendessen vom Vortag, 7–12 Uhr → Frühstück, 12–17 Uhr → Mittagessen, ab 17 Uhr → Abendessen (ist die Mahlzeit leer, zählt die davor). „3 von 4“ heißt: Von 4 Mahlzeiten mit diesem Lebensmittel folgte 3-mal diese Beschwerde. Ein Muster ist ein Hinweis, kein Beweis – bei anhaltenden Beschwerden ärztlich abklären lassen.</p>
    </div>
    ${mealTagList.length ? `<div class="card section"><p class="eyebrow">Häufigste Beschwerden nach dem Essen</p>${hbars(a.mealCount)}</div>
    <div class="card section"><p class="eyebrow">Beschwerden nach Mahlzeit</p>
      <div class="phase-table meal-table"><span></span>${MEALS.map(m => `<span class="ph">${m.label}</span>`).join('')}
      ${mealTagList.map(t => `<span class="pt">${esc(t)}</span>${MEALS.map(m => { const v = a.perMeal[m.k][t] || 0; return `<span class="pc" style="background:rgba(210,122,98,${(v / a.mealCount[t] * 0.7).toFixed(2)})">${v || ''}</span>`; }).join('')}`).join('')}</div></div>` : ''}
    <p class="tiny-hint">${a.mealsTotal} Mahlzeiten ausgewertet.</p>`;
}
function diaryExportView(diary) {
  const n = Object.keys(diary).length;
  return `<div class="card"><p class="eyebrow">Zeitraum</p>
      <div class="seg" style="margin:6px 0 4px">${[[1, '1 Monat'], [3, '3 Monate'], [0, 'Alles']].map(([v, l]) => `<button class="${exportMonths === v ? 'on' : ''}" data-range="${v}">${l}</button>`).join('')}</div>
      <p class="small muted" style="margin:8px 0 0">${n} ${n === 1 ? 'Tag' : 'Tage'} mit Einträgen insgesamt</p></div>
    <div class="stack section">
      <button class="btn btn-lime btn-block" id="xlsx" ${n ? '' : 'disabled'}>${ICON.list} Als Excel exportieren</button>
      <button class="btn btn-ghost btn-block" id="pdf" ${n ? '' : 'disabled'}>${ICON.list} Als PDF exportieren</button>
      <button class="btn btn-ghost btn-block" id="docpdf" ${cycleInfo(diary).hasData ? '' : 'disabled'}>${ICON.list} Arzt-Bericht (PDF)</button>
    </div>
    <div class="card section small">
      <p style="margin:0 0 6px"><b>Excel</b> – fünf Blätter: <i>Tagebuch</i> (ein Tag pro Zeile), <i>Mahlzeiten</i> (jede Mahlzeit mit den Beschwerden danach – ideal zum Filtern nach Lebensmitteln), <i>Beschwerden</i> (jede Beschwerde mit Uhrzeit und vermuteter Mahlzeit), <i>Zyklen</i> und <i>Auswertung</i>. Ideal zum eigenen Filtern und Sortieren.</p>
      <p style="margin:0"><b>PDF</b> – übersichtlicher Bericht zum Ansehen, Ausdrucken oder für die Frauenärztin: Zusammenfassung, Tabelle aller Einträge und Auswertung.</p>
      <p style="margin:6px 0 0"><b>Arzt-Bericht</b> – kompakt auf etwa einer Seite für den Termin: Zykluslängen und Schwankung, Periodendauer und Stärke, jeder Zyklus einzeln, häufigste Beschwerden mit Phase, mögliche Auslöser beim Essen und Platz für eigene Fragen.</p>
    </div>
    <p class="tiny-hint">Die Datei wird auf deinem Gerät erstellt. Auf dem iPhone öffnet sich danach das Teilen-Menü (z. B. „In Dateien sichern“).</p>`;
}

async function runExport(btn, kind) {
  const diary = db.diary(); const info = cycleInfo(diary);
  const { from, to } = rangeOf(diary, exportMonths);
  const label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Wird erstellt …';
  try {
    const args = { diary, info, from, to, name: db.activeProfile().name };
    const blob = kind === 'xlsx' ? await buildXlsx(args) : kind === 'doc' ? await buildDoctorPdf(args) : await buildPdf(args);
    await saveBlob(blob, kind === 'doc' ? `Zyklusbericht_${from}_bis_${to}.pdf` : `Tagebuch_${from}_bis_${to}.${kind}`);
  } catch (e) {
    console.error(e); toast('Export fehlgeschlagen – bitte mit Internet erneut versuchen');
  } finally { btn.disabled = false; btn.innerHTML = label; }
}

async function saveBlob(blob, filename) {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare?.({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file], title: filename }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Datei gespeichert');
  return true;
}

// ---------- Sicherung: Datei mit allen Daten + monatliche Erinnerung ----------
const BACKUP_DAYS = 30;
const daysSince = iso => iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : null;

async function downloadBackup() {
  const name = (db.activeProfile()?.name || 'profil').replace(/[^\wäöüÄÖÜß-]+/g, '_');
  const ok = await saveBlob(new Blob([db.exportJson()], { type: 'application/json' }), `gymlog-${name}-${todayKey()}.json`);
  if (ok) { db.setSetting('lastBackup', new Date().toISOString()); db.setSetting('backupSnooze', null); }
  return ok;
}

function backupDue() {
  if (db.setting('backupRemind') === false) return false;
  if (db.sessions().length + Object.keys(db.diary()).length < 5) return false; // erst, wenn es etwas zu sichern gibt
  const snooze = db.setting('backupSnooze');
  if (snooze && Date.now() < new Date(snooze).getTime()) return false;
  const d = daysSince(db.setting('lastBackup'));
  return d === null || d >= BACKUP_DAYS;
}

function backupCard() {
  if (!backupDue()) return '';
  const d = daysSince(db.setting('lastBackup'));
  return `<div class="backup-card section">
    <div><b>Zeit für eine Sicherung</b><span class="small muted" style="display:block">${d === null ? 'Bisher gibt es keine Sicherung.' : `Letzte Sicherung vor ${d} Tagen.`} Eine Datei mit allen Trainings und Einträgen – am besten in „Dateien“ oder iCloud ablegen.</span></div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn btn-sm btn-lime" id="bkNow">Jetzt sichern</button><button class="btn btn-sm btn-ghost" id="bkLater">In 7 Tagen erinnern</button></div>
  </div>`;
}

function bindBackupCard() {
  $('#bkNow')?.addEventListener('click', async () => { if (await downloadBackup()) { toast('Sicherung erstellt'); renderHome(); } });
  $('#bkLater')?.addEventListener('click', () => { db.setSetting('backupSnooze', new Date(Date.now() + 7 * 86400000).toISOString()); renderHome(); });
}

function diaryDaySheet(k) {
  const d = normDay(db.diaryDay(k));
  const info = cycleInfo(db.diary());
  const st = dayStatus(info, db.diary(), k);
  let flow = d.period || '';
  const cycleTags = new Set(d.cycleTags);
  const atEnd = diffDays(todayKey(), k) >= 0;
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between">
      <button class="icon-btn" id="dprev" aria-label="Vortag">${ICON.back}</button>
      <div style="text-align:center"><p class="eyebrow" style="margin:0">${st.cycleDay ? `Zyklustag ${st.cycleDay}${st.phase ? ` · ${st.phase}` : ''}` : 'Zyklus'}</p><div class="h-display h-md">${fmtDateLong(parseKey(k))}</div></div>
      <button class="icon-btn" id="dnext" aria-label="Nächster Tag" style="transform:scaleX(-1)" ${atEnd ? 'disabled' : ''}>${ICON.back}</button>
    </div>
    <div class="section"><p class="eyebrow">Periode</p>
      <div class="seg flow-seg" id="flow">${[['', 'Keine'], ...Object.entries(FLOW)].map(([v, l]) => `<button class="${flow === v ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div></div>
    <div class="section"><p class="eyebrow">Beschwerden</p>
      <div class="tag-pick">${CYCLE_COMPLAINTS.map(t => `<button class="mus-chip ${cycleTags.has(t) ? 'on' : ''}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <input id="c_note" class="input" style="margin-top:10px" placeholder="Weitere Beschwerden oder Notizen" value="${esc(d.cycleNote)}"></div>
    <button class="btn btn-lime btn-block section" id="dsave">Speichern</button>`, body => {
    // Nur Zyklus-Felder ändern – Mahlzeiten des Tages bleiben erhalten
    const persist = () => db.setDiaryDay(k, { ...db.diaryDay(k), tags: undefined, complaints: undefined, period: flow || undefined, cycleTags: [...cycleTags], cycleNote: $('#c_note', body).value });
    $$('#flow button', body).forEach(b => b.onclick = () => { flow = b.dataset.v; $$('#flow button', body).forEach(x => x.classList.toggle('on', x === b)); });
    $$('[data-t]', body).forEach(b => b.onclick = () => { const t = b.dataset.t; cycleTags.has(t) ? cycleTags.delete(t) : cycleTags.add(t); b.classList.toggle('on', cycleTags.has(t)); });
    $('#dsave', body).onclick = () => { persist(); closeSheet(); toast('Gespeichert'); if (route.last === 'tagebuch') renderTagebuch(); else route(); };
    $('#dprev', body).onclick = () => { persist(); diaryDaySheet(addDays(k, -1)); };
    $('#dnext', body).onclick = () => { if (!atEnd) { persist(); diaryDaySheet(addDays(k, 1)); } };
  });
}
// ---------- Rezepte (eigener Reiter, gemeinsam mit der verbundenen Person) ----------
const recipesEnabled = () => db.setting('recipes') !== false;
let recipes = null, recipeQuery = '', recipeFilter = 'alle', recipeErr = null, recipeLoading = null;
const RECIPE_ERR = {
  setup: 'Rezepte sind in Supabase noch nicht eingerichtet. Führe einmal setup-rezepte.sql im SQL Editor aus.',
  setup_fn: 'Die Import-Funktion „rezept-import“ ist in Supabase nicht erreichbar – fehlt sie, ist ihr Code leer oder läuft sie in einen Fehler?',
  fn_down: 'Die Import-Funktion in Supabase antwortet nicht. Meist ist ihr Code leer oder unvollständig – Inhalt von supabase-rezept-import.ts einfügen und neu bereitstellen.',
  offline: 'Keine Verbindung. Bitte mit Internet erneut versuchen.',
  local: 'Der Link-Import funktioniert nur mit Login (Cloud-Modus).',
  unreachable: 'Die Seite konnte nicht geladen werden. Stimmt der Link?',
  not_html: 'Unter dem Link liegt keine Webseite.',
  too_large: 'Die Seite ist zu groß zum Auslesen.',
  invalid_url: 'Das ist kein gültiger Link.',
  blocked: 'Die Rezeptseite hat den Abruf blockiert. Bitte in ein paar Minuten erneut versuchen – oder das Rezept als PDF speichern und hochladen.',
  not_found: 'Unter diesem Link gibt es keine Seite (mehr).',
  auth: 'Die Anmeldung ist abgelaufen. Bitte einmal ab- und wieder anmelden.',
};
const recipeErrText = e => (RECIPE_ERR[e?.message] || 'Das hat nicht geklappt. Bitte erneut versuchen.') + (e?.detail ? ` (Code: ${e.detail})` : '');
const allRecipes = () => (recipes ||= db.cachedRecipes());
const myId = () => db.currentUser()?.id || 'local';
const RICON = {
  book: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10M9 8h5"/></svg>',
  pdf: '<svg class="ico" viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M8.5 13h1.5a1.25 1.25 0 0 1 0 2.5H8.5V18m0-5v0M13 13v5h1a2.5 2.5 0 0 0 0-5zM18 13h-2v5m0-2.5h1.6" style="stroke-width:1.4"/></svg>',
  link: '<svg class="ico" viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  star: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/></svg>',
  share: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4M6 12v7a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-7"/></svg>',
  filter: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
  cook: '<svg class="ico" viewBox="0 0 24 24"><path d="M7 14a4 4 0 1 1 2.2-7.4A4 4 0 0 1 17 7a3.5 3.5 0 1 1 0 7v5H7zM7 17h10"/></svg>',
  cart: '<svg class="ico" viewBox="0 0 24 24"><path d="M3.5 4.5h2.2l2 10.5h10l1.8-7.5H7"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/></svg>',
  camera: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/></svg>',
};

async function loadRecipes(force = false) {
  if (recipeLoading) return recipeLoading;
  if (!force && recipes && loadRecipes.at && Date.now() - loadRecipes.at < 30000) return recipes;
  recipeLoading = db.fetchRecipes().then(list => { recipes = list; recipeErr = null; loadRecipes.at = Date.now(); return list; })
    .catch(e => { recipeErr = e.message; return allRecipes(); })
    .finally(() => { recipeLoading = null; });
  return recipeLoading;
}

const recipeText = r => [r.title, r.subtitle, r.category, r.intro, ...(r.groups || []).flatMap(g => [g.name, ...g.items]), ...(r.tags || [])].join(' ').toLowerCase();
const mainCat = r => (r.category || '').split('·')[0].trim();

// Filter: Zeit, Ernährung, glutenfrei/laktosefrei, „ohne …“
const recipeF = { time: 0, diet: '', gf: false, lf: false, avoid: [] };
const TIMES = [20, 30, 45, 60];
// Favoriten: bei bearbeitbaren Rezepten im Rezept (favBy), bei nur lesbaren Rezepten anderer in den eigenen Einstellungen
const favOthers = () => db.setting('favOthers') || [];
const isMyFav = r => favList(r).includes(myId()) || favOthers().includes(r.id);
const favPeople = r => conns().filter(c => favList(r).includes(c.id));
const isPartnerFav = r => favPeople(r).length > 0;
const recipePeople = () => conns().filter(c => granted(c, 'recipes') || grants(c, 'recipes'));
// Ändern darf, wem das Rezept gehört – oder wem die Besitzerin „Rezepte bearbeiten“ freigegeben hat
const canEditRecipe = r => !db.cloudEnabled || !r.owner || r.owner === myId() || (granted(connById(r.owner), 'recipes') && granted(connById(r.owner), 'edit'));
const dietOk = (r, want) => { const d = recipeDiet(r); return want === 'vegetarisch' ? d === 'vegan' || d === 'vegetarisch' : d === want; };
function recipePass(r) {
  if (r.kind === 'pdf' && (recipeF.time || recipeF.diet || recipeF.avoid.length)) return false;
  if (recipeF.time) { const m = recipeMinutes(r); if (!m || m > recipeF.time) return false; }
  if (recipeF.diet && !dietOk(r, recipeF.diet)) return false;
  if (recipeF.gf && !r.glutenfree) return false;
  if (recipeF.lf && !(r.lactosefree || recipeDiet(r) === 'vegan')) return false;
  return recipeF.avoid.every(k => !recipeHas(r, k));
}
const activeFilters = () => [
  recipeF.time && [`time`, `bis ${recipeF.time} Min.`],
  recipeF.diet && ['diet', recipeF.diet === 'vegetarisch' ? 'Vegetarisch (inkl. vegan)' : DIETS[recipeF.diet]],
  recipeF.gf && ['gf', 'Glutenfrei'], recipeF.lf && ['lf', 'Laktosefrei'],
  ...recipeF.avoid.map(k => [`avoid:${k}`, AVOID[k].label]),
].filter(Boolean);
function clearFilter(k) {
  if (k === 'time') recipeF.time = 0; else if (k === 'diet') recipeF.diet = ''; else if (k === 'gf' || k === 'lf') recipeF[k] = false;
  else recipeF.avoid = recipeF.avoid.filter(x => `avoid:${x}` !== k);
}
function recipeFilterSheet() {
  const draw = body => {
    const n = allRecipes().filter(recipePass).length;
    body.innerHTML = `<div class="sheet-grip"></div>
      <div class="row between" style="margin-bottom:10px"><h2 class="h-display h-lg" style="margin:0">Filter</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
      <p class="eyebrow">Zeit insgesamt</p>
      <div class="chip-row wrap">${[[0, 'egal'], ...TIMES.map(t => [t, `bis ${t} Min.`])].map(([v, l]) => `<button class="chip ${recipeF.time === v ? 'on' : ''}" data-ft="${v}">${l}</button>`).join('')}</div>
      <p class="eyebrow section">Ernährung</p>
      <div class="chip-row wrap">${[['', 'alles'], ['vegan', 'Vegan'], ['vegetarisch', 'Vegetarisch'], ['fisch', 'Mit Fisch'], ['fleisch', 'Mit Fleisch']].map(([v, l]) => `<button class="chip ${recipeF.diet === v ? 'on' : ''}" data-fd="${v}">${l}</button>`).join('')}</div>
      <div class="chip-row wrap" style="margin-top:8px"><button class="chip ${recipeF.gf ? 'on' : ''}" data-fb="gf">Glutenfrei</button><button class="chip ${recipeF.lf ? 'on' : ''}" data-fb="lf">Laktosefrei</button></div>
      <p class="eyebrow section">Ohne</p>
      <div class="chip-row wrap">${Object.entries(AVOID).map(([k, a]) => `<button class="chip ${recipeF.avoid.includes(k) ? 'on' : ''}" data-fa="${k}">${a.label}</button>`).join('')}</div>
      <p class="tiny-hint" style="margin-top:10px">„Ohne …“ und die Ernährung erkennt die App an den Zutaten. Glutenfrei und laktosefrei hakst du beim Bearbeiten eines Rezepts an. Die Zeit stammt aus „Gesamt“ bzw. Vorbereitung + Kochzeit.</p>
      <button class="btn btn-lime btn-block section" data-close>${n} ${n === 1 ? 'Rezept' : 'Rezepte'} anzeigen</button>
      ${activeFilters().length ? '<button class="btn btn-ghost btn-block" id="freset" style="margin-top:8px">Alle Filter zurücksetzen</button>' : ''}`;
    const re = () => { draw(body); renderRezepte(); };
    $$('[data-ft]', body).forEach(b => b.onclick = () => { recipeF.time = +b.dataset.ft; re(); });
    $$('[data-fd]', body).forEach(b => b.onclick = () => { recipeF.diet = b.dataset.fd; re(); });
    $$('[data-fb]', body).forEach(b => b.onclick = () => { recipeF[b.dataset.fb] = !recipeF[b.dataset.fb]; re(); });
    $$('[data-fa]', body).forEach(b => b.onclick = () => { const k = b.dataset.fa; recipeF.avoid = recipeF.avoid.includes(k) ? recipeF.avoid.filter(x => x !== k) : [...recipeF.avoid, k]; re(); });
    $('#freset', body)?.addEventListener('click', () => { Object.assign(recipeF, { time: 0, diet: '', gf: false, lf: false, avoid: [] }); re(); });
  };
  openSheet('', body => draw(body));
}

function renderRezepte() {
  if ((recipeTab || prefs.recipeTab) === 'plan') return renderMealPlan();
  const list = allRecipes();
  const q = recipeQuery.trim().toLowerCase();
  const cats = [...new Set(list.map(mainCat).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'));
  const rp = recipePeople(), partner = rp.length ? namesOf(rp) : null;
  const hasPartnerFav = list.some(isPartnerFav);
  const favBy = conns().filter(c => list.some(r => favList(r).includes(c.id)));
  if (!['alle', 'fav', 'pfav'].includes(recipeFilter) && !cats.includes(recipeFilter)) recipeFilter = 'alle';
  if (recipeFilter === 'pfav' && !hasPartnerFav) recipeFilter = 'alle';
  const catOk = r => recipeFilter === 'alle' || (recipeFilter === 'fav' ? isMyFav(r) : recipeFilter === 'pfav' ? isPartnerFav(r) : mainCat(r) === recipeFilter);
  const shown = list.filter(r => catOk(r) && recipePass(r) && (!q || q.split(/\s+/).every(w => recipeText(r).includes(w))))
    .sort((a, b) => (a.title || '').localeCompare(b.title || '', 'de'));
  const af = activeFilters();
  view.innerHTML = `${topBar('Rezepte', `${list.length} ${list.length === 1 ? 'Rezept' : 'Rezepte'}${partner ? ` · gemeinsam mit ${esc(partner)}` : ''}`)}
    ${recipeSeg('list')}
    ${regroupBanner()}
    ${recipeErr && RECIPE_ERR[recipeErr] && recipeErr !== 'offline' ? `<div class="info-box" style="margin-bottom:12px">${esc(RECIPE_ERR[recipeErr])}</div>` : ''}
    <div class="row" style="gap:8px;margin-bottom:10px">
      <input id="rq" class="input" style="flex:1;min-width:0" type="search" placeholder="Rezept oder Zutat suchen" value="${esc(recipeQuery)}" autocomplete="off">
      ${list.length ? `<button class="btn btn-ghost r-filterbtn ${af.length ? 'on' : ''}" id="rfilter" aria-label="Filter">${RICON.filter}${af.length ? `<span class="r-fcount">${af.length}</span>` : ''}</button>` : ''}
      <button class="btn btn-lime" id="radd" style="height:48px;padding:0 16px">${ICON.plus} Neu</button>
    </div>
    ${list.length ? `<div class="chip-row" id="rcats">${[['alle', 'Alle'], ['fav', partner ? '★ Meine' : '★ Favoriten'], ...(hasPartnerFav ? [['pfav', `★ Go-To von ${favBy.length === 1 ? connName(favBy[0]) : 'anderen'}`]] : []), ...cats.map(c => [c, c])].map(([k, l]) => `<button class="chip ${recipeFilter === k ? 'on' : ''}" data-rc="${esc(k)}">${esc(l)}</button>`).join('')}</div>` : ''}
    ${af.length ? `<div class="chip-row wrap r-active">${af.map(([k, l]) => `<button class="chip on" data-rf="${esc(k)}" aria-label="Filter ${esc(l)} entfernen">${esc(l)} ✕</button>`).join('')}</div>` : ''}
    <div class="stack" id="rlist">${shown.map(recipeCardHtml).join('') || (list.length
      ? '<p class="muted small" style="text-align:center;padding:24px 0">Nichts gefunden.</p>'
      : `<div class="empty"><div class="r-empty-ic">${RICON.book}</div><h2 class="h-display h-lg">Eure Rezeptsammlung</h2><p class="muted">Füge Links von Rezeptseiten ein – die App macht daraus ein Rezept im einheitlichen Layout. Eigene PDFs, Fotos aus dem Kochbuch und Screenshots kannst du direkt hochladen.</p><button class="btn btn-lime" id="radd2">${ICON.plus} Erstes Rezept hinzufügen</button></div>`)}</div>`;
  bindTop(); bindRecipeSeg(); bindRegroup();
  const rq = $('#rq');
  rq.oninput = () => { recipeQuery = rq.value; const pos = rq.selectionStart; renderRezepte(); const n = $('#rq'); n.focus(); n.setSelectionRange(pos, pos); };
  $$('[data-rc]').forEach(b => b.onclick = () => { recipeFilter = b.dataset.rc; renderRezepte(); });
  $$('[data-rf]').forEach(b => b.onclick = () => { clearFilter(b.dataset.rf); renderRezepte(); });
  $('#rfilter')?.addEventListener('click', recipeFilterSheet);
  $('#radd').onclick = addRecipeSheet; $('#radd2')?.addEventListener('click', addRecipeSheet);
  $$('[data-rid]').forEach(b => b.onclick = () => recipeSheet(b.dataset.rid));
  $$('[data-rimg]').forEach(async el => { try { const u = await db.recipeFileUrl(el.dataset.rimg); if (u) el.style.backgroundImage = `url("${u}")`; } catch { /* Platzhalter bleibt */ } });
  if (!loadRecipes.at && !recipeLoading) loadRecipes().then(() => { if (route.last === 'rezepte' && !document.activeElement?.matches('#rq')) renderRezepte(); });
}

// ---------- Zutaten-Gruppen für schon importierte Rezepte nachladen ----------
// Betrifft Rezepte von Webseiten, deren Zutaten noch in einer einzigen Liste ohne Überschrift stehen.
// Die Seite wird erneut gelesen; die vorhandenen Zutaten (auch selbst geänderte) werden nur in Gruppen sortiert.
// grpChecked: 2 = mit der aktuellen Erkennung geprüft (ältere Markierungen werden noch einmal geprüft).
const REGROUP_V = 2;
let regroupRun = null;
const flatItems = r => (r.groups || []).flatMap(g => g.items || []);
const regroupTodo = () => allRecipes().filter(r => canEditRecipe(r) && r.kind !== 'pdf' && r.source?.url && r.grpChecked !== REGROUP_V && !(r.groups || []).some(g => g.name) && flatItems(r).length >= 3);
// Ein Rezept mit seiner Originalseite abgleichen → { status, n?, detail? }
// status: grouped | none | nogroups (Seite hat keine Bestandteile) | old_fn | fatal | error
async function regroupOne(raw, { usePage = false } = {}) {
  let res;
  try { res = await db.importRecipeUrl(raw.source.url); }
  catch (e) {
    if (['setup', 'setup_fn', 'offline', 'local', 'auth', 'fn_down'].includes(e.message)) return { status: 'fatal', detail: recipeErrText(e) };
    return { status: 'error', detail: recipeErrText(e) };
  }
  if (res?.outline == null) return { status: 'old_fn' };
  const page = parseImport(res);
  const pageNamed = (page.groups || []).filter(g => g.name).length;
  let groups = groupsFromOutline(flatItems(raw), res.outline);
  // Zutaten wurden in der App geändert und passen nicht mehr zur Seite → auf Wunsch die Zutaten der Seite übernehmen
  if (!groups && usePage && pageNamed >= 2) groups = page.groups;
  const status = groups ? 'grouped' : pageNamed >= 2 ? 'none' : 'nogroups';
  upsertLocal(await db.saveRecipe({ ...raw, ...(groups ? { groups } : {}), grpChecked: REGROUP_V }));
  return { status, n: groups?.length, pageNamed };
}
const REGROUP_TXT = {
  grouped: r => `in ${r.n} Bestandteile sortiert`,
  nogroups: () => 'Die Seite teilt die Zutaten nicht auf',
  none: () => 'Bestandteile gefunden, aber die Zutaten wurden in der App geändert – im Rezept einzeln abgleichen',
  error: r => `Seite nicht erreichbar${r.detail ? ` (${r.detail})` : ''}`,
};
function regroupBanner() {
  if (!db.cloudEnabled) return '';
  if (regroupRun) return `<div class="info-box regroup" id="rgBox"><b>Rezepte werden mit den Originalseiten abgeglichen …</b><span class="small muted" style="display:block" id="rgTxt">${esc(regroupRun.txt || '')}</span></div>`;
  const n = regroupTodo().length;
  if (!n || db.setting('regroupHide2')) return '';
  return `<div class="info-box regroup" id="rgBox"><b>Zutaten nach Bestandteilen sortieren</b>
    <span class="small muted" style="display:block;margin:2px 0 10px">Viele Rezeptseiten teilen die Zutaten auf, z. B. „Für den Teig“ und „Für die Creme“. ${n} ${n === 1 ? 'Rezept' : 'Rezepte'} von Webseiten ${n === 1 ? 'kann' : 'können'} jetzt mit der Originalseite abgeglichen werden. Dann stimmen auch die Mengen im Kochmodus pro Schritt.</span>
    <div class="row" style="gap:8px"><button class="btn btn-sm btn-lime" id="rgGo">Jetzt abgleichen</button><button class="btn btn-sm btn-ghost" id="rgHide">Nicht jetzt</button></div></div>`;
}
function bindRegroup() {
  $('#rgHide')?.addEventListener('click', () => { db.setSetting('regroupHide2', true); renderRezepte(); });
  $('#rgGo')?.addEventListener('click', async () => {
    const todo = regroupTodo(); regroupRun = { txt: '' };
    const results = []; let fatal = null;
    const show = txt => { regroupRun.txt = txt; const el = $('#rgTxt'); if (el) el.textContent = txt; };
    renderRezepte();
    for (const [i, raw] of todo.entries()) {
      show(`${i + 1} von ${todo.length}: ${raw.title || 'Rezept'}`);
      const r = await regroupOne(raw);
      if (r.status === 'old_fn' || r.status === 'fatal') { fatal = r; break; }
      results.push([raw, r]);
    }
    regroupRun = null;
    if (route.last === 'rezepte') renderRezepte();
    if (fatal) { regroupFailSheet(fatal); return; }
    const ok = results.filter(([, r]) => r.status === 'grouped').length;
    openSheet(`<div class="sheet-grip"></div>
      <div class="row between" style="margin-bottom:6px"><h2 class="h-display h-lg">Abgleich fertig</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
      <p class="small muted" style="margin:0 0 12px">${ok ? `${ok} ${ok === 1 ? 'Rezept wurde' : 'Rezepte wurden'} nach Bestandteilen sortiert.` : 'Es wurde kein Rezept umsortiert.'}</p>
      <div class="card li-card">${results.map(([raw, r]) => `<div class="li-row"><span class="li-check ${r.status === 'grouped' ? 'on' : ''}">${r.status === 'grouped' ? ICON.check : ''}</span><div class="li-main"><b>${esc(raw.title || 'Rezept')}</b><span class="small muted">${esc(REGROUP_TXT[r.status](r))}</span></div></div>`).join('')}</div>
      <button class="btn btn-lime btn-block section" data-close>Fertig</button>`);
  });
}
function regroupFailSheet(r) {
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:6px"><h2 class="h-display h-lg">Abgleich nicht möglich</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    ${r.status === 'old_fn'
      ? `<p class="muted">In Supabase läuft noch die alte Fassung der Import-Funktion. Sie schickt den Seitentext noch nicht mit, darum kann die App die Bestandteile nicht erkennen.</p>
         <p class="small muted">Supabase → Edge Functions → <b>rezept-import</b> → Code komplett durch den neuen Inhalt von <b>supabase-rezept-import.ts</b> ersetzen → <b>Deploy</b>. „Verify JWT“ bleibt aus.</p>`
      : `<p class="muted">${esc(r.detail || 'Die Import-Funktion ist nicht erreichbar.')}</p>`}
    <button class="btn btn-lime btn-block section" data-close>OK</button>`);
}

// ---------- Essensplan für die Woche (im Reiter Rezepte) ----------
// Eigene Einträge liegen in den Profil-Einstellungen (mealPlan), die der verbundenen Person
// kommen aus der Partner-Zusammenfassung (plan). Jeder bearbeitet nur seine eigenen Einträge.
let recipeTab = null, planWeek = 0;
const PLAN_SLOTS = [['breakfast', 'Morgens'], ['lunch', 'Mittags'], ['dinner', 'Abends']];
const slotLabel = s => (PLAN_SLOTS.find(x => x[0] === s) || PLAN_SLOTS[2])[1];
const myMealPlan = () => db.setting('mealPlan') || [];
// Alte Einträge (älter als 8 Wochen) fallen beim Speichern weg
const saveMealPlan = l => { const cut = addDays(todayKey(), -56); db.setSetting('mealPlan', l.filter(x => x.date >= cut)); };
const sharedPlan = () => { const from = addDays(todayKey(), -7); return myMealPlan().filter(x => x.date >= from).slice(0, 200).map(({ id, date, slot, rid, text, cook }) => ({ id, date, slot, rid, text, ...(cook ? { cook } : {}) })); };
function mealPlanAll() {
  const theirs = conns().filter(c => granted(c, 'plan')).flatMap(c => (c.data?.plan || []).map(x => ({ ...x, own: false, by: connName(c), byId: c.id })));
  return [...myMealPlan().map(x => ({ ...x, own: true })), ...theirs];
}
const planTitle = x => (x.rid && allRecipes().find(r => r.id === x.rid)?.title) || x.text || 'Rezept';
// Wer kocht: Konto-ID (ich oder eine verbundene Person) oder 'both' – absolut gespeichert, damit es bei allen gleich angezeigt wird
const planPeopleOf = () => conns().filter(c => granted(c, 'plan') || grants(c, 'plan'));
function cookLabel(x) {
  if (!x.cook) return '';
  if (x.cook === 'both') return 'Gemeinsam';
  if (x.cook === myId()) return 'Ich';
  const c = connById(x.cook); return c ? connName(c) : '';
}
const cookTag = x => { const l = cookLabel(x); return l ? `<span class="cook-tag ${x.cook === 'both' ? 'both' : x.cook === myId() ? 'me' : ''}" title="kocht: ${esc(l)}">${RICON.cook}${esc(l)}</span>` : ''; };
const weekStartOf = k => addDays(k, -((parseKey(k).getDay() + 6) % 7));
function isoWeekNo(k) {
  const thu = addDays(weekStartOf(k), 3); // Donnerstag bestimmt das Jahr der Woche
  const thu1 = addDays(weekStartOf(`${thu.slice(0, 4)}-01-04`), 3);
  return 1 + Math.round(diffDays(thu1, thu) / 7);
}
const recipeSeg = tab => `<div class="seg plan-seg" style="margin-bottom:12px"><button class="${tab === 'list' ? 'on' : ''}" data-rt="list">Sammlung</button><button class="${tab === 'plan' ? 'on' : ''}" data-rt="plan">Wochenplan</button></div>`;
const bindRecipeSeg = () => $$('[data-rt]').forEach(b => b.onclick = () => { recipeTab = b.dataset.rt; prefs.recipeTab = recipeTab; savePrefs(); renderRezepte(); });

function renderMealPlan() {
  const t = todayKey(), ws = addDays(weekStartOf(t), planWeek * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const all = mealPlanAll(), planPeople = conns().filter(c => granted(c, 'plan') || grants(c, 'plan')), paired = planPeople.length > 0, P = namesOf(planPeople);
  const order = s => PLAN_SLOTS.findIndex(x => x[0] === s);
  const wTitle = planWeek === 0 ? 'Diese Woche' : planWeek === 1 ? 'Nächste Woche' : planWeek === -1 ? 'Letzte Woche' : `KW ${isoWeekNo(ws)}`;
  const dShort = k => parseKey(k).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });
  const count = all.filter(x => x.date >= ws && x.date <= days[6]).length;
  view.innerHTML = `${topBar('Rezepte', paired ? `Wochenplan · gemeinsam mit ${esc(P)}` : 'Wochenplan')}
    ${recipeSeg('plan')}
    <div class="mp-week">
      <button class="icon-btn" id="mpPrev" aria-label="Woche davor">‹</button>
      <button class="mp-wtitle" id="mpNow"><b>${wTitle}</b><span class="small muted">${dShort(ws)} – ${dShort(days[6])} · ${count ? `${count} ${count === 1 ? 'Gericht' : 'Gerichte'}` : 'noch leer'}</span></button>
      <button class="icon-btn" id="mpNext" aria-label="Woche danach">›</button>
    </div>
    ${shopButtonHtml()}
    <div class="stack">${days.map(k => {
      const items = all.filter(x => x.date === k).sort((a, b) => order(a.slot) - order(b.slot));
      const wd = parseKey(k).toLocaleDateString('de-DE', { weekday: 'long' });
      return `<div class="card mp-day ${k === t ? 'today' : ''} ${k < t ? 'past' : ''}">
        <div class="mp-dhead"><span><b>${wd}</b> <span class="small muted">${dShort(k)}</span>${k === t ? ' <span class="tag">Heute</span>' : ''}</span>
          <button class="icon-btn mp-add" data-mp-add="${k}" aria-label="Gericht für ${wd} planen">${ICON.plus}</button></div>
        ${items.length ? items.map(x => `<button class="mp-item" data-mp="${esc(x.id)}" data-own="${x.own ? 1 : ''}">
            <span class="meal-lbl">${slotLabel(x.slot)}</span><span class="ellipsis">${esc(planTitle(x))}</span>
            ${cookTag(x)}${x.own ? '' : `<span class="li-check other" title="von ${esc(x.by)}">${esc(x.by[0]?.toUpperCase() || '?')}</span>`}
            ${x.rid ? `<span class="mp-rec" title="Rezept">${RICON.book}</span>` : ''}</button>`).join('') : ''}
      </div>`;
    }).join('')}</div>
    <p class="tiny-hint">Tippe auf ＋, um ein Rezept oder etwas Eigenes (z. B. „Reste“ oder „Essen gehen“) einzuplanen.${planPeople.some(c => grants(c, 'plan')) ? ` ${esc(namesOf(planPeople.filter(c => grants(c, 'plan'))))} sieht deinen Plan.` : ''}${planPeople.some(c => granted(c, 'plan')) ? ' Gerichte anderer sind mit ihrem Anfangsbuchstaben markiert.' : ''}</p>`;
  bindTop(); bindRecipeSeg();
  $('#mpPrev').onclick = () => { planWeek--; renderMealPlan(); };
  $('#mpNext').onclick = () => { planWeek++; renderMealPlan(); };
  $('#mpNow').onclick = () => { if (planWeek) { planWeek = 0; renderMealPlan(); } };
  $('#shopOpen')?.addEventListener('click', () => shopList() ? shopViewSheet() : shopBuildSheet());
  $('#shopNew')?.addEventListener('click', () => shopBuildSheet());
  $$('[data-mp-add]').forEach(b => b.onclick = () => planEntrySheet({ date: b.dataset.mpAdd }));
  $$('[data-mp]').forEach(b => b.onclick = () => {
    const x = all.find(i => i.id === b.dataset.mp); if (!x) return;
    if (x.own) planEntrySheet(x);
    else if (x.rid && allRecipes().some(r => r.id === x.rid)) recipeSheet(x.rid);
    else toast(`Eingeplant von ${x.by}`);
  });
  if (!loadRecipes.at && !recipeLoading) loadRecipes().then(() => { if (route.last === 'rezepte' && $('#sheet').hidden) renderRezepte(); });
  const before = JSON.stringify(mealPlanAll());
  refreshPartner().then(() => { if (route.last === 'rezepte' && (recipeTab || prefs.recipeTab) === 'plan' && $('#sheet').hidden && JSON.stringify(mealPlanAll()) !== before) renderMealPlan(); });
}

// Home-Karte „Essensplan“: heute und morgen, unabhängig vom Reiter Essen
function foodPlanHomeCard() {
  const t = todayKey(), tm = addDays(t, 1);
  const all = mealPlanAll(), order = s => PLAN_SLOTS.findIndex(x => x[0] === s);
  const ofDay = k => all.filter(x => x.date === k).sort((a, b) => order(a.slot) - order(b.slot));
  const weekEnd = addDays(weekStartOf(t), 6);
  const later = all.filter(x => x.date > tm && x.date <= weekEnd).length;
  const nextUp = !later ? all.filter(x => x.date > tm).sort((a, b) => a.date.localeCompare(b.date))[0] : null;
  const dayBlock = (k, label) => {
    const items = ofDay(k);
    return `<div class="fp-day"><div class="fp-dlabel"><b>${label}</b><span class="small muted">${parseKey(k).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })}</span></div>
      <div class="fp-items">${items.length ? items.map(x => `<button class="fp-item" data-fp="${esc(x.id)}"><span class="meal-lbl">${slotLabel(x.slot)}</span><span class="ellipsis">${esc(planTitle(x))}</span>${cookTag(x)}${x.own ? '' : `<span class="li-check other" title="von ${esc(x.by)}">${esc(x.by[0]?.toUpperCase() || '?')}</span>`}${x.rid ? `<span class="mp-rec">${RICON.book}</span>` : ''}</button>`).join('')
        : `<button class="fp-empty" data-fp-add="${k}">${ICON.plus} noch nichts geplant</button>`}</div></div>`;
  };
  return `<div class="section"><div class="section-head"><h2 class="h-display h-md">Essensplan</h2><a class="small muted" href="#/rezepte" id="fpWeek">Woche ›</a></div>
    <div class="card fp-card">${dayBlock(t, 'Heute')}${dayBlock(tm, 'Morgen')}
      <div class="fp-foot"><span class="small muted">${later ? `Diese Woche noch ${later} ${later === 1 ? 'weiteres Gericht' : 'weitere Gerichte'}` : nextUp ? `Als Nächstes: ${esc(planTitle(nextUp))} · ${parseKey(nextUp.date).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })}` : 'Sonst ist diese Woche noch nichts geplant'}</span>
        <button class="small lime link-btn" data-fp-add="${ofDay(t).length && !ofDay(tm).length ? tm : t}">${ICON.plus} Einplanen</button></div>
    </div></div>`;
}
function bindFoodPlanHome(root) {
  if (!$('.fp-card', root)) return;
  $('#fpWeek', root).onclick = ev => { ev.preventDefault(); recipeTab = 'plan'; prefs.recipeTab = 'plan'; savePrefs(); planWeek = 0; go('rezepte'); };
  $$('[data-fp-add]', root).forEach(b => b.onclick = () => planEntrySheet({ date: b.dataset.fpAdd }, renderHome));
  $$('[data-fp]', root).forEach(b => b.onclick = () => {
    const x = mealPlanAll().find(i => i.id === b.dataset.fp); if (!x) return;
    const hasRec = x.rid && allRecipes().some(r => r.id === x.rid);
    if (hasRec) recipeSheet(x.rid);
    else if (x.own) planEntrySheet(x, renderHome);
    else toast(`Eingeplant von ${x.by}`);
  });
  // Rezepttitel einmal nachladen (nur einmal pro Start, damit es ohne Netz keine Schleife gibt)
  if (!loadRecipes.at && !recipeLoading && !bindFoodPlanHome.tried && mealPlanAll().some(x => x.rid)) (bindFoodPlanHome.tried = true) && loadRecipes().then(() => { if (route.last === 'home' && $('#sheet').hidden) renderHome(); });
}

// Gericht einplanen oder ändern: Rezept aus der Sammlung oder freier Text
function planEntrySheet(orig, after) {
  const isNew = !orig.id;
  let slot = orig.slot || 'dinner', rid = orig.rid || null, cook = orig.cook || null;
  // „Wer kocht?“ nur, wenn der Wochenplan mit jemandem geteilt ist
  const pp = planPeopleOf();
  const cookOpts = pp.length ? [[myId(), 'Ich'], ...pp.map(c => [c.id, connName(c)]), ['both', 'Gemeinsam']] : [];
  const startText = orig.id ? planTitle(orig) : (orig.text || '');
  const recs = allRecipes().filter(r => r.title).sort((a, b) => (isMyFav(b) - isMyFav(a)) || a.title.localeCompare(b.title, 'de'));
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg">${isNew ? 'Gericht einplanen' : 'Geplantes Gericht'}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <div class="field"><label for="mpText">Was gibt's?</label><input id="mpText" class="input" maxlength="100" value="${esc(startText)}" placeholder="Rezept suchen oder frei eintragen" autocomplete="off"></div>
    <div class="mp-recs" id="mpRecs"></div>
    <div class="field" style="margin-top:12px"><label>Mahlzeit</label><div class="chip-row" style="margin:0">${PLAN_SLOTS.map(([k, l]) => `<button type="button" class="chip ${slot === k ? 'on' : ''}" data-slot="${k}">${l}</button>`).join('')}</div></div>
    ${cookOpts.length ? `<div class="field"><label>Wer kocht?</label><div class="chip-row" style="margin:0">${cookOpts.map(([k, l]) => `<button type="button" class="chip ${cook === k ? 'on' : ''}" data-cook="${esc(k)}" aria-pressed="${cook === k}">${esc(l)}</button>`).join('')}</div></div>` : ''}
    <div class="field"><label for="mpDate">Tag</label><input id="mpDate" class="input" type="date" value="${esc(orig.date || todayKey())}"></div>
    <div class="err" id="mpErr"></div>
    <button class="btn btn-lime btn-block section" id="mpSave">${isNew ? 'Einplanen' : 'Speichern'}</button>
    ${!isNew && rid ? '<button class="btn btn-ghost btn-block" id="mpOpen" style="margin-top:8px">Rezept öffnen</button>' : ''}
    ${!isNew ? '<button class="btn btn-block btn-danger" id="mpDel" style="background:transparent;margin-top:8px">Aus dem Plan entfernen</button>' : ''}`, body => {
    const inp = $('#mpText', body), box = $('#mpRecs', body);
    const drawRecs = () => {
      const q = inp.value.trim().toLowerCase();
      const hit = rid && recs.find(r => r.id === rid);
      const list = hit && hit.title === inp.value ? [hit] : recs.filter(r => !q || q.split(/\s+/).every(w => recipeText(r).includes(w))).slice(0, q ? 8 : 6);
      box.innerHTML = list.length ? `<p class="eyebrow" style="margin:0 0 6px">${q ? 'Passende Rezepte' : 'Aus eurer Sammlung'}</p>${list.map(r => `<button type="button" class="mp-rec-opt ${r.id === rid ? 'on' : ''}" data-pick="${esc(r.id)}"><span class="ellipsis">${esc(r.title)}</span>${r.id === rid ? ICON.check : isMyFav(r) ? '<span class="lime">★</span>' : ''}</button>`).join('')}`
        : q ? '<p class="small muted" style="margin:0">Kein Rezept gefunden – wird als eigener Eintrag gespeichert.</p>' : '';
      $$('[data-pick]', box).forEach(b => b.onclick = () => { const r = recs.find(x => x.id === b.dataset.pick); rid = r.id; inp.value = r.title; $('#mpErr', body).textContent = ''; drawRecs(); });
    };
    inp.oninput = () => { if (rid && recs.find(r => r.id === rid)?.title !== inp.value) rid = null; $('#mpErr', body).textContent = ''; drawRecs(); };
    drawRecs();
    $$('[data-slot]', body).forEach(b => b.onclick = () => { slot = b.dataset.slot; $$('[data-slot]', body).forEach(x => x.classList.toggle('on', x === b)); });
    // Nochmal tippen = offen lassen
    $$('[data-cook]', body).forEach(b => b.onclick = () => { cook = cook === b.dataset.cook ? null : b.dataset.cook; $$('[data-cook]', body).forEach(x => { x.classList.toggle('on', x.dataset.cook === cook); x.setAttribute('aria-pressed', x.dataset.cook === cook); }); });
    const done = msg => { closeSheet(); if (msg) toast(msg); if (after) after(); else if (route.last === 'rezepte') renderRezepte(); };
    $('#mpSave', body).onclick = () => {
      const text = inp.value.trim(), date = $('#mpDate', body).value;
      if (!text) { $('#mpErr', body).textContent = 'Such ein Rezept aus oder schreib, was es gibt.'; return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { $('#mpErr', body).textContent = 'Wähle einen Tag.'; return; }
      const entry = { id: orig.id || db.uid(), date, slot, text, ...(rid ? { rid } : {}), ...(cook ? { cook } : {}) };
      saveMealPlan([...myMealPlan().filter(x => x.id !== entry.id), entry]);
      navigator.vibrate?.(15);
      const wd = parseKey(date).toLocaleDateString('de-DE', { weekday: 'long' });
      done(isNew ? `Eingeplant für ${date === todayKey() ? 'heute' : wd} ${slotLabel(slot).toLowerCase()}` : 'Gespeichert');
    };
    $('#mpOpen', body)?.addEventListener('click', () => recipeSheet(rid));
    $('#mpDel', body)?.addEventListener('click', () => { saveMealPlan(myMealPlan().filter(x => x.id !== orig.id)); done('Aus dem Plan entfernt'); });
  });
}

// ---------- Einkaufsliste aus dem Wochenplan ----------
// Zeitraum frei wählbar; Gerichte einzeln an/aus und mit Portionen. Die Liste wird gespeichert (shopList),
// abgehakt wird direkt in der App; teilen geht als Text (z. B. WhatsApp oder Erinnerungen).
const shopList = () => db.setting('shopList') || null;
const saveShopList = l => db.setSetting('shopList', l);
const shopOpenCount = l => l ? l.groups.reduce((n, g) => n + g.items.filter(i => !l.done?.[i.key]).length, 0) + (l.extra || []).filter(i => !i.done).length : 0;
function shopButtonHtml() {
  const l = shopList(), open = shopOpenCount(l);
  const range = l ? `${fmtKey(l.from)} – ${fmtKey(l.to)}` : '';
  return `<div class="shop-bar"><button class="btn btn-ghost" id="shopOpen" style="flex:1">${RICON.cart} ${l ? `Einkaufsliste <span class="small muted">· ${open ? `${open} offen` : 'alles erledigt'} · ${range}</span>` : 'Einkaufsliste erstellen'}</button>
    ${l ? `<button class="icon-btn" id="shopNew" aria-label="Neue Einkaufsliste erstellen">${ICON.plus}</button>` : ''}</div>`;
}
async function shopBuildSheet(state = null) {
  if (!loadRecipes.at && !recipeLoading) await loadRecipes().catch(() => {});
  const t = todayKey(), ws = weekStartOf(t);
  const prev = shopList();
  const st = state || { from: t, to: addDays(t, 6), off: new Set(), portions: {} };
  const PRESETS = [['Nächste 7 Tage', t, addDays(t, 6)], ['Bis Sonntag', t, addDays(ws, 6)], ['Nächste Woche', addDays(ws, 7), addDays(ws, 13)], ['Nächste 3 Tage', t, addDays(t, 2)]];
  const draw = body => {
    const order = s => PLAN_SLOTS.findIndex(x => x[0] === s);
    const inRange = mealPlanAll().filter(x => x.date >= st.from && x.date <= st.to).sort((a, b) => a.date.localeCompare(b.date) || order(a.slot) - order(b.slot));
    const recOf = x => x.rid && allRecipes().find(r => r.id === x.rid && r.kind !== 'pdf' && (r.groups || []).some(g => g.items.length));
    const withRec = inRange.filter(recOf), without = inRange.filter(x => !recOf(x));
    const on = withRec.filter(x => !st.off.has(x.id));
    const dshort = k => parseKey(k).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });
    body.innerHTML = `<div class="sheet-grip"></div>
      <div class="row between" style="margin-bottom:6px"><h2 class="h-display h-lg" style="margin:0">Einkaufsliste</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
      <p class="small muted" style="margin:0 0 12px">Für welche Tage kauft ihr ein? Alle Zutaten der geplanten Rezepte werden zusammengerechnet.</p>
      <div class="chips" style="margin-bottom:10px">${PRESETS.map(([l, a, b], i) => `<button class="chip ${st.from === a && st.to === b ? 'on' : ''}" data-pre="${i}">${l}</button>`).join('')}</div>
      <div class="od-grid"><label class="field"><span class="eyebrow">von</span><input id="shFrom" class="input" type="date" value="${st.from}"></label><label class="field"><span class="eyebrow">bis</span><input id="shTo" class="input" type="date" value="${st.to}" min="${st.from}"></label></div>
      <p class="eyebrow" style="margin-top:6px">Gerichte (${on.length}/${withRec.length})</p>
      ${withRec.length ? `<div class="card li-card">${withRec.map(x => {
        const r = recOf(x), base = baseServings(r.servings), por = st.portions[x.id] ?? base;
        return `<div class="li-row shop-dish ${st.off.has(x.id) ? 'off' : ''}">
          <button class="li-check ${st.off.has(x.id) ? '' : 'on'}" data-shon="${esc(x.id)}" aria-pressed="${!st.off.has(x.id)}" aria-label="${esc(r.title)} mitnehmen">${ICON.check}</button>
          <div class="li-main"><b>${esc(r.title)}</b><span class="small muted">${dshort(x.date)} · ${slotLabel(x.slot)}${cookLabel(x) ? ` · kocht: ${esc(cookLabel(x))}` : ''}${x.own ? '' : ` · von ${esc(x.by)}`}</span></div>
          ${base ? `<div class="stepper"><button class="icon-btn" data-por="${esc(x.id)}" data-d="-1" aria-label="weniger Portionen">−</button><span><b>${fmtNum(por)}</b><small>Port.</small></span><button class="icon-btn" data-por="${esc(x.id)}" data-d="1" aria-label="mehr Portionen">+</button></div>` : ''}
        </div>`; }).join('')}</div>` : `<div class="info-box">In diesem Zeitraum sind keine Rezepte mit Zutaten eingeplant.</div>`}
      ${without.length ? `<p class="tiny-hint">Ohne Rezept, daher nicht in der Liste: ${esc(without.map(planTitle).join(', '))}</p>` : ''}
      <button class="btn btn-lime btn-block section" id="shMake" ${on.length ? '' : 'disabled'}>${RICON.cart} Liste erstellen</button>
      ${prev ? `<p class="tiny-hint">Ersetzt die bisherige Liste (${fmtKey(prev.from)} – ${fmtKey(prev.to)}). Abgehakte Zutaten bleiben abgehakt, wenn sie wieder vorkommen.</p>` : ''}`;
    const redraw = () => draw(body);
    $$('[data-pre]', body).forEach(b => b.onclick = () => { const p = PRESETS[+b.dataset.pre]; st.from = p[1]; st.to = p[2]; redraw(); });
    $('#shFrom', body).onchange = e => { st.from = e.target.value || st.from; if (st.to < st.from) st.to = st.from; redraw(); };
    $('#shTo', body).onchange = e => { st.to = e.target.value || st.to; if (st.to < st.from) st.from = st.to; redraw(); };
    $$('[data-shon]', body).forEach(b => b.onclick = () => { const id = b.dataset.shon; if (st.off.has(id)) st.off.delete(id); else st.off.add(id); redraw(); });
    $$('[data-por]', body).forEach(b => b.onclick = () => {
      const x = withRec.find(i => i.id === b.dataset.por), base = baseServings(recOf(x).servings);
      st.portions[x.id] = Math.max(1, (st.portions[x.id] ?? base) + +b.dataset.d); redraw();
    });
    $('#shMake', body).onclick = () => {
      const dishes = on.map(x => { const r = recOf(x), base = baseServings(r.servings); return { recipe: r, factor: base ? (st.portions[x.id] ?? base) / base : 1, label: r.title }; });
      const groups = buildShoppingList(dishes);
      const keys = new Set(groups.flatMap(g => g.items.map(i => i.key)));
      const done = Object.fromEntries(Object.entries(prev?.done || {}).filter(([k]) => keys.has(k)));
      saveShopList({ from: st.from, to: st.to, made: new Date().toISOString(), dishes: on.map(x => recOf(x).title), groups, done, extra: (prev?.extra || []).filter(i => !i.done) });
      toast(`${keys.size} Zutaten aus ${dishes.length} ${dishes.length === 1 ? 'Gericht' : 'Gerichten'}`);
      shopViewSheet();
      if (route.last === 'rezepte') renderRezepte();
    };
  };
  openSheet('', draw);
}
function shopText(l) {
  const lines = [`Einkaufsliste ${fmtKey(l.from)} – ${fmtKey(l.to)}`];
  for (const g of l.groups) {
    const open = g.items.filter(i => !l.done?.[i.key]); if (!open.length) continue;
    lines.push('', `${g.area}:`, ...open.map(i => `- ${i.amount ? `${i.amount} ` : ''}${i.name}`));
  }
  const ex = (l.extra || []).filter(i => !i.done);
  if (ex.length) lines.push('', 'Außerdem:', ...ex.map(i => `- ${i.text}`));
  return lines.join('\n');
}
function shopViewSheet() {
  const l = shopList(); if (!l) return shopBuildSheet();
  const open = shopOpenCount(l);
  const row = (key, label, sub, done, attr) => `<div class="li-row ${done ? 'done' : ''}"><button class="li-check ${done ? 'on' : ''}" ${attr}="${esc(key)}" aria-pressed="${done}" aria-label="${esc(label)} abhaken">${ICON.check}</button><div class="li-main"><b>${esc(label)}</b>${sub ? `<span class="small muted">${esc(sub)}</span>` : ''}</div></div>`;
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:4px"><h2 class="h-display h-lg" style="margin:0">Einkaufsliste</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="small muted" style="margin:0 0 12px">${fmtKey(l.from)} – ${fmtKey(l.to)} · ${l.dishes.length} ${l.dishes.length === 1 ? 'Gericht' : 'Gerichte'} · ${open ? `${open} offen` : 'alles erledigt ✓'}</p>
    <div class="row" style="gap:8px;margin-bottom:12px"><button class="btn btn-lime" id="shShare" style="flex:1">${RICON.share} Teilen / kopieren</button><button class="btn btn-ghost" id="shRe" style="flex:1">Zeitraum ändern</button></div>
    <form class="list-add" id="shAdd"><input class="input" id="shIn" placeholder="Noch etwas dazu, z. B. Spülmittel" maxlength="80" autocomplete="off" enterkeyhint="done"><button class="btn btn-lime" aria-label="Hinzufügen">${ICON.plus}</button></form>
    ${l.groups.map(g => `<p class="eyebrow" style="margin:14px 0 6px">${esc(g.area)}</p><div class="card li-card">${g.items.map(i => row(i.key, `${i.amount ? `${i.amount} ` : ''}${i.name}`, i.from.length > 1 || l.dishes.length > 1 ? `für ${i.from.join(', ')}` : '', !!l.done?.[i.key], 'data-shk')).join('')}</div>`).join('')}
    ${(l.extra || []).length ? `<p class="eyebrow" style="margin:14px 0 6px">Außerdem</p><div class="card li-card">${l.extra.map(i => row(i.id, i.text, '', !!i.done, 'data-shx')).join('')}</div>` : ''}
    <p class="tiny-hint">Mengen sind aus den Rezepten zusammengerechnet und gerundet. „Vorrat“ sind Dinge, die meist im Haus sind.</p>`, body => {
    const save = fn => { const x = shopList(); fn(x); saveShopList(x); navigator.vibrate?.(10); shopViewSheet(); if (route.last === 'rezepte') renderRezepte(); };
    $$('[data-shk]', body).forEach(b => b.onclick = () => save(x => { x.done ||= {}; if (x.done[b.dataset.shk]) delete x.done[b.dataset.shk]; else x.done[b.dataset.shk] = 1; }));
    $$('[data-shx]', body).forEach(b => b.onclick = () => save(x => { const i = x.extra.find(e => e.id === b.dataset.shx); if (i) i.done = !i.done; }));
    $('#shAdd', body).onsubmit = e => { e.preventDefault(); const text = $('#shIn', body).value.trim(); if (!text) return; save(x => { x.extra = [...(x.extra || []), { id: db.uid(), text }]; }); setTimeout(() => $('#shIn')?.focus(), 30); };
    $('#shRe', body).onclick = () => shopBuildSheet({ from: l.from, to: l.to, off: new Set(), portions: {} });
    $('#shShare', body).onclick = async () => {
      const text = shopText(l);
      try { if (navigator.share) { await navigator.share({ title: 'Einkaufsliste', text }); return; } } catch (e) { if (e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(text); toast('Liste kopiert – zum Einfügen z. B. in WhatsApp'); } catch { toast('Kopieren ging nicht'); }
    };
  });
}

// ---------- Rezept aus Fotos oder Screenshots ----------
async function imageUploadSheet(files) {
  files = [...files].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name)).slice(0, 6);
  if (!files.length) { toast('Bitte ein Foto oder einen Screenshot wählen'); return; }
  openSheet(`<div class="sheet-grip"></div><div style="text-align:center;padding:24px 0 8px"><div class="r-empty-ic">${RICON.camera}</div><b style="display:block">${files.length === 1 ? 'Foto wird gelesen' : `${files.length} Fotos werden gelesen`}</b><p class="small muted" style="margin:4px 0 18px">Die Texterkennung läuft auf deinem Gerät – das Bild wird nicht hochgeladen. Beim ersten Mal dauert es etwas länger.</p></div>${progressHtml('iprog')}<div class="err" id="ierr"></div>`);
  const pr = progress($('#iprog'));
  let lines;
  try { lines = await ocrImages(files, (p, l) => pr.set(p, l)); }
  catch (e) {
    console.warn('Texterkennung', e); pr.hide();
    const ierr = $('#ierr'); if (ierr) ierr.innerHTML = `Das Foto konnte nicht gelesen werden${navigator.onLine ? '' : ' (beim ersten Mal ist Internet nötig)'}. <button class="link-btn lime" data-close>Schließen</button>`;
    return;
  }
  pr.set(95, 'Zutaten und Schritte werden erkannt …');
  const d = parseRecipeText(lines);
  const draft = { ...newRecipe(), ...d, kind: 'recipe', id: db.uid(), isNew: true };
  draft.title ||= 'Rezept aus Foto';
  draft.ocrNote = !lines.length ? 'Auf dem Bild wurde kein Text erkannt. Am besten klappt ein gerades, scharfes Foto bei gutem Licht.'
    : d.found ? 'Aus dem Foto gelesen – die Texterkennung kann sich bei Zahlen und Umlauten vertun, bitte kurz prüfen.'
    : 'Text erkannt, aber keine Abschnitte „Zutaten“ oder „Zubereitung“ gefunden. Der erkannte Text steht unter Zubereitung – bitte aufteilen.';
  if (lines.length && !d.found) draft.steps = [{ title: '', text: lines.map(l => l.text).join('\n') }];
  pr.set(100, d.found ? `Fertig – ${draft.groups.reduce((n, g) => n + g.items.length, 0)} Zutaten, ${draft.steps.length} Schritte` : 'Fertig'); await sleep(400);
  recipeEditor(draft);
}

function recipeCardHtml(r) {
  const min = r.kind === 'pdf' ? null : recipeMinutes(r);
  const diet = r.kind === 'pdf' ? null : recipeDiet(r);
  const meta = [mainCat(r), r.kind === 'pdf' ? 'PDF' : min ? `${min} Min.` : r.total, diet === 'vegan' || diet === 'vegetarisch' ? DIETS[diet] : '', r.glutenfree ? 'glutenfrei' : '', r.owner && r.owner !== myId() && r.by ? `von ${r.by}` : ''].filter(Boolean).join(' · ');
  const fp = favPeople(r);
  const badges = [isMyFav(r) && '<span class="r-fav on" title="Dein Favorit">★</span>', ...fp.slice(0, 2).map(c => `<span class="r-gofav" title="Go-To von ${esc(connName(c))}">${esc(connInitial(c))}★</span>`)].filter(Boolean).join('');
  return `<button class="card r-card" data-rid="${esc(r.id)}">
    <span class="r-thumb ${r.image ? '' : 'none'}" ${r.image ? `data-rimg="${esc(r.image)}"` : ''}>${r.image ? '' : (r.kind === 'pdf' ? RICON.pdf : RICON.book)}</span>
    <span class="r-txt"><b>${esc(r.title || 'Ohne Titel')}</b>${r.subtitle ? `<span class="small muted ellipsis" style="display:block">${esc(r.subtitle)}</span>` : ''}<span class="small muted" style="display:block">${esc(meta)}${r.incomplete ? ' · <span class="lime">ergänzen</span>' : ''}</span></span>
    ${badges ? `<span class="r-badges">${badges}</span>` : ''}
  </button>`;
}

// Fortschrittsanzeige in Prozent für Import, PDF-Auslesen und Speichern
const progressHtml = id => `<div class="r-prog" id="${id}" hidden role="progressbar" aria-valuemin="0" aria-valuemax="100"><div class="r-prog-top"><span class="r-prog-label"></span><b class="r-prog-pct">0 %</b></div><div class="r-prog-bar"><i></i></div></div>`;
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
function progress(el) {
  let cur = 0, timer = null;
  const set = (p, label) => {
    if (!el?.isConnected) { clearInterval(timer); return; }
    cur = Math.max(cur, Math.min(100, p)); el.hidden = false;
    el.querySelector('i').style.width = `${cur}%`;
    el.querySelector('.r-prog-pct').textContent = `${Math.round(cur)} %`;
    el.setAttribute('aria-valuenow', Math.round(cur));
    if (label) el.querySelector('.r-prog-label').textContent = label;
  };
  return {
    set: (p, label) => { clearInterval(timer); set(p, label); },
    // Für Schritte ohne messbaren Fortschritt (Warten auf den Server): läuft langsam auf „to“ zu
    creep(to, label, ms = 6000) {
      clearInterval(timer); set(cur, label);
      const from = cur, t0 = Date.now();
      timer = setInterval(() => set(from + (to - from) * (1 - Math.exp(-(Date.now() - t0) / ms * 2.5))), 150);
    },
    hide() { clearInterval(timer); cur = 0; if (el) el.hidden = true; },
  };
}

function upsertLocal(r) { recipes = [...allRecipes().filter(x => x.id !== r.id), r]; }

// Detailansicht im einheitlichen Layout
// Zutatenliste: Menge + Einheit in eigener Spalte, auf gewünschte Portionen umgerechnet
function ingrHtml(r, factor) {
  return r.groups.map(g => `<div class="r-group">${g.name ? `<b class="r-gname">${esc(g.name)}</b>` : ''}${g.items.map(i => {
    const p = scaleIngredient(i, factor); const amt = [p.amount, p.unit].filter(Boolean).join(' ');
    return `<div class="r-item"><span class="r-amt${factor !== 1 && p.qty ? ' scaled' : ''}">${esc(amt)}</span><span>${esc(p.name)}</span></div>`;
  }).join('')}</div>`).join('');
}

async function recipeSheet(id) {
  const raw = allRecipes().find(x => x.id === id); if (!raw) return;
  const r = normalizeRecipe(raw);
  const base = baseServings(r.servings);
  let serv = base;
  const facts = [['Portionen', r.servings], ['Vorbereitung', r.prep], ['Kochzeit', r.cook], ['Gesamt', r.total]].filter(f => f[1]);
  const src = r.source?.url;
  const canEdit = canEditRecipe(raw);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:8px">
      <button class="icon-btn r-favbtn ${isMyFav(r) ? 'on' : ''}" id="rfav" aria-label="Mein Favorit" aria-pressed="${isMyFav(r)}">${RICON.star}</button>
      <div class="row" style="gap:8px">
        ${r.kind === 'recipe' ? `<button class="icon-btn" id="rpdf" aria-label="Als PDF teilen oder speichern">${RICON.share}</button>` : ''}
        ${canEdit ? `<button class="icon-btn" id="redit" aria-label="Bearbeiten">${ICON.edit}</button>` : ''}
        <button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button>
      </div>
    </div>
    <div class="recipe">
      ${r.category ? `<p class="r-cat">${esc(r.category)}</p>` : ''}
      <h2 class="r-title">${esc(r.title || 'Ohne Titel')}${r.subtitle ? `<br>${esc(r.subtitle)}` : ''}</h2>
      ${r.intro ? `<p class="r-intro">${esc(r.intro)}</p>` : ''}
      ${(() => {
        if (r.kind === 'pdf') return '';
        const d = recipeDiet(r);
        const t = [d && DIETS[d], r.glutenfree && 'Glutenfrei', r.lactosefree && 'Laktosefrei', ...favPeople(r).map(c => `★ Go-To von ${connName(c)}`)].filter(Boolean);
        return t.length ? `<div class="r-tags">${t.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>` : '';
      })()}
      ${r.image ? '<div class="r-img" id="rimg"></div>' : ''}
      ${(r.steps || []).length ? `<button class="btn btn-lime btn-block r-cookbtn" id="rcook">${ICON.cook} Kochmodus starten</button>` : ''}
      <button class="btn btn-ghost btn-block" id="rplan" style="margin-top:8px">${ICON.plus} In den Wochenplan</button>
      ${r.kind === 'pdf' ? `<div class="r-pdfbox">${RICON.pdf}<div><b>PDF-Rezept</b><span class="small muted" style="display:block">${r.by ? `hochgeladen von ${esc(r.by)}` : 'eigene Datei'}${r.createdAt ? ` · ${fmtDate(r.createdAt)}` : ''}</span></div></div>
        ${canEdit ? '<button class="btn btn-lime btn-block" id="rconv" style="margin-top:12px">Als Rezept übernehmen</button>' : ''}<div style="margin-top:12px">${progressHtml('cprog')}</div>
        <p class="tiny-hint" style="margin-top:6px">Liest Zutaten, Schritte und Bild aus dem PDF. Das Original bleibt erhalten.</p>
        <div class="row" style="gap:10px;margin-top:10px"><button class="btn btn-ghost" id="ropen" style="flex:1">PDF öffnen</button><button class="btn btn-ghost" id="rshare" style="flex:1">Teilen / Speichern</button></div>` : ''}
      ${facts.length ? `<div class="r-facts" style="--n:${facts.length}">${facts.map(([k, v]) => `<div><b>${k}</b><span data-fact="${k}">${esc(v)}</span></div>`).join('')}</div>` : ''}
      ${(r.groups || []).length ? `<div class="row between r-ihead"><h3 class="r-h" style="margin:0">Zutaten</h3>${base ? `<div class="r-serv"><button class="icon-btn" id="rsm" aria-label="Weniger Portionen">−</button><span id="rsv" aria-live="polite">${esc(r.servings)} Portionen</span><button class="icon-btn" id="rsp" aria-label="Mehr Portionen">+</button></div>` : ''}</div><div class="r-ingr" id="ringr">${ingrHtml(r, 1)}</div>` : ''}
      ${(r.steps || []).length ? `<h3 class="r-h">Zubereitung</h3><ol class="r-steps">${r.steps.map((s, i) => `<li><span class="r-no">${String(i + 1).padStart(2, '0')}</span><p>${s.title ? `<b>${esc(/[.!?:]$/.test(s.title) ? s.title : `${s.title}.`)}</b> ` : ''}${esc(s.text)}</p></li>`).join('')}</ol>` : ''}
      ${r.remark ? `<div class="r-remark"><b>Anmerkung</b> · ${esc(r.remark)}</div>` : ''}
      ${r.tip ? `<div class="r-tip"><b>Kleiner Tipp</b> · ${esc(r.tip)}</div>` : ''}
      ${r.kind === 'recipe' && !(r.groups || []).length && !(r.steps || []).length ? `<div class="info-box">Zu diesem Rezept sind noch keine Zutaten und Schritte hinterlegt.${src ? ' Auf der Seite wurden keine Rezeptdaten gefunden.' : ''} ${canEdit ? `Tippe auf ${ICON.edit} zum Ergänzen.` : ''}</div>` : ''}
      ${r.note ? `<p class="r-note">${esc(r.note)}</p>` : ''}
      ${r.kind === 'recipe' && r.pdf ? `<div class="r-pdfbox" style="margin-top:14px">${RICON.pdf}<div style="flex:1"><b>Original-PDF</b><span class="small muted" style="display:block">so wie es hochgeladen wurde</span></div><button class="btn btn-sm btn-ghost" id="ropen">Öffnen</button><button class="icon-btn" id="rshare" aria-label="Original-PDF teilen">${RICON.share}</button></div>` : ''}
      ${src ? `<a class="small lime link-btn" href="${esc(src)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;gap:6px;margin-top:8px">${RICON.link} Originalseite öffnen</a>` : ''}
      ${src && r.kind === 'recipe' && db.cloudEnabled && canEdit ? `<button class="small muted link-btn" id="rregroup" style="display:flex;gap:6px;margin-top:8px">↻ Zutaten mit der Originalseite abgleichen</button>` : ''}
    </div>
    ${canEdit ? '<button class="btn btn-block btn-danger section" id="rdel" style="background:transparent">Rezept löschen</button>' : `<p class="tiny-hint section">Rezept von ${esc(r.by || connName(connById(r.owner)))} – nur ansehen, kochen und einplanen.</p>`}`, body => {
    if (r.image) db.recipeFileUrl(r.image).then(u => { const el = $('#rimg', body); if (el && u) el.style.backgroundImage = `url("${u}")`; }).catch(() => {});
    // Favorit pro Person: jede verbundene Person hat ihren eigenen Stern
    $('#rfav', body).onclick = async e => {
      const btn = e.currentTarget; const was = isMyFav(r);
      // Fremde Rezepte ohne Bearbeiten-Freigabe: Favorit nur in den eigenen Einstellungen merken
      if (!canEdit) {
        const f = favOthers().filter(x => x !== r.id); if (!was) f.push(r.id);
        db.setSetting('favOthers', f); btn.classList.toggle('on', !was); btn.setAttribute('aria-pressed', !was);
        toast(was ? 'Kein Favorit mehr' : 'Zu deinen Favoriten'); if (route.last === 'rezepte') renderRezepte(); return;
      }
      if (was && favOthers().includes(r.id)) db.setSetting('favOthers', favOthers().filter(x => x !== r.id));
      const favBy = was ? favList(r).filter(x => x !== myId()) : [...favList(r), myId()];
      const upd = { ...raw, favBy }; delete upd.fav;
      btn.classList.toggle('on', !was); btn.setAttribute('aria-pressed', !was);
      try { upsertLocal(await db.saveRecipe(upd)); r.favBy = favBy; delete r.fav; toast(was ? 'Kein Favorit mehr' : 'Zu deinen Favoriten'); if (route.last === 'rezepte') renderRezepte(); }
      catch (err) { btn.classList.toggle('on', was); toast(recipeErrText(err)); }
    };
    $('#rcook', body)?.addEventListener('click', () => cookMode(r, serv / (base || 1)));
    $('#redit', body)?.addEventListener('click', () => recipeEditor(r));
    $('#rregroup', body)?.addEventListener('click', async e => {
      const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Originalseite wird gelesen …';
      let res = await regroupOne(raw);
      if (res.status === 'none' && confirm('Auf der Seite sind die Zutaten in Bestandteile aufgeteilt, aber deine Zutaten wurden in der App geändert und passen nicht mehr dazu.\n\nZutaten von der Originalseite übernehmen? Deine Änderungen an den Zutaten gehen dabei verloren.')) res = await regroupOne(raw, { usePage: true });
      if (res.status === 'old_fn' || res.status === 'fatal') { regroupFailSheet(res); return; }
      if (res.status === 'grouped') { toast(`Zutaten in ${res.n} Bestandteile sortiert`); if (route.last === 'rezepte') renderRezepte(); recipeSheet(r.id); return; }
      toast(res.status === 'none' ? 'Nichts geändert' : REGROUP_TXT[res.status](res));
      btn.disabled = false; btn.textContent = '↻ Zutaten mit der Originalseite abgleichen';
    });
    $('#rplan', body).onclick =() => planEntrySheet({ rid: r.id, text: r.title, date: todayKey() }, () => { if (route.last === 'rezepte') renderRezepte(); });
    // Portionsrechner: Mengen proportional umrechnen
    const setServ = n => {
      serv = Math.max(1, Math.min(60, n));
      const txt = serv === base ? r.servings : String(serv);
      $('#rsv', body).textContent = `${txt} ${serv === 1 && serv !== base ? 'Portion' : 'Portionen'}`;
      $('#rsv', body).classList.toggle('changed', serv !== base);
      const f = $('[data-fact="Portionen"]', body); if (f) f.textContent = txt;
      $('#ringr', body).innerHTML = ingrHtml(r, serv / base);
      $('#rsm', body).disabled = serv <= 1;
    };
    $('#rsm', body)?.addEventListener('click', () => setServ(Math.ceil(serv) - 1));
    $('#rsp', body)?.addEventListener('click', () => setServ(Math.floor(serv) + 1));
    $('#rsv', body)?.addEventListener('click', () => setServ(base));
    $('#rconv', body)?.addEventListener('click', async e => {
      const btn = e.currentTarget; btn.hidden = true;
      const pr = progress($('#cprog', body));
      try {
        pr.creep(15, 'PDF wird geladen …', 2000);
        const data = await db.recipeFileData(r.pdf);
        const buf = await (await fetch(data)).arrayBuffer();
        const draft = await pdfToDraft(buf, '', r, pr);
        pr.set(100, 'Fertig'); await sleep(350);
        recipeEditor({ ...draft, id: r.id, owner: r.owner, pdf: r.pdf, fav: r.fav, by: r.by, createdAt: r.createdAt, isNew: true, converted: true });
      } catch (err) { toast(recipeErrText(err)); pr.hide(); btn.hidden = false; }
    });
    $('#rpdf', body)?.addEventListener('click', async e => {
      const btn = e.currentTarget; btn.disabled = true; toast('PDF wird erstellt …');
      try { const img = r.image ? await db.recipeFileData(r.image).catch(() => null) : null; await saveBlob(await buildRecipePdf(r, img, serv !== base ? serv : null), pdfFileName(r)); }
      catch { toast('PDF konnte nicht erstellt werden'); }
      btn.disabled = false;
    });
    $('#ropen', body)?.addEventListener('click', async () => {
      const w = window.open('', '_blank');
      try { const u = await db.recipeFileUrl(r.pdf); if (w) w.location.href = u; else location.href = u; }
      catch (err) { w?.close(); toast(recipeErrText(err)); }
    });
    $('#rshare', body)?.addEventListener('click', async () => {
      try { const d = await db.recipeFileData(r.pdf); const blob = await (await fetch(d)).blob(); await saveBlob(new Blob([blob], { type: 'application/pdf' }), pdfFileName(r)); }
      catch (err) { toast(recipeErrText(err)); }
    });
    $('#rdel', body)?.addEventListener('click', async () => {
      if (!confirm(`„${r.title || 'Rezept'}“ wirklich löschen?${recipePeople().some(c => grants(c, 'recipes')) ? ' Es verschwindet auch bei den Personen, mit denen du Rezepte teilst.' : ''}`)) return;
      try { await db.deleteRecipe(r); recipes = allRecipes().filter(x => x.id !== r.id); closeSheet(); toast('Rezept gelöscht'); if (route.last === 'rezepte') renderRezepte(); }
      catch (err) { toast(recipeErrText(err)); }
    });
  });
}

function addRecipeSheet() {
  openSheet(`<div class="sheet-grip"></div>
    <h2 class="h-display h-lg" style="margin-bottom:6px">Rezept hinzufügen</h2>
    <p class="small muted" style="margin:0 0 14px">Link einfügen – die App liest die Rezeptseite aus und bringt alles ins einheitliche Layout. Mehrere Links auf einmal gehen auch, z. B. direkt aus der WhatsApp-Gruppe kopiert.</p>
    <textarea id="rlinks" class="input textarea" rows="3" placeholder="https://…" autocomplete="off"></textarea>
    <div class="err" id="rlerr"></div>
    ${progressHtml('rprog')}
    <button class="btn btn-lime btn-block" id="rimport" style="margin-top:8px">${RICON.link} Link übernehmen</button>
    <div class="r-or"><span>oder</span></div>
    <div class="qa-grid2">
      <label class="r-opt r-opt-wide">${RICON.camera}<b>Foto oder Screenshot</b><span class="small muted">Kochbuch-Seite, Instagram, Zettel – auch mehrere Bilder für ein Rezept</span><input type="file" id="rimgin" accept="image/*" multiple hidden></label>
      <label class="r-opt">${RICON.pdf}<b>PDF hochladen</b><span class="small muted">eigene Rezept-Datei</span><input type="file" id="rpdfin" accept="application/pdf,.pdf" hidden></label>
      <button class="r-opt" id="rself">${ICON.edit}<b>Selbst eintragen</b><span class="small muted">Zutaten und Schritte</span></button>
    </div>`, body => {
    const ta = $('#rlinks', body), err = $('#rlerr', body);
    ta.oninput = () => err.textContent = '';
    $('#rself', body).onclick = () => recipeEditor({ ...newRecipe(), id: db.uid() });
    $('#rpdfin', body).onchange = e => { const f = e.target.files[0]; if (f) pdfUploadSheet(f); };
    $('#rimgin', body).onchange = e => { if (e.target.files.length) imageUploadSheet(e.target.files); };
    $('#rimport', body).onclick = async e => {
      const btn = e.currentTarget;
      const urls = [...new Set((ta.value.match(/https?:\/\/[^\s<>"'„“]+/g) || []).map(u => u.replace(/[).,;!?]+$/, '')))];
      if (!urls.length) { err.textContent = 'Füge mindestens einen Link ein, der mit https:// beginnt.'; return; }
      const known = new Set(allRecipes().map(r => r.source?.url).filter(Boolean));
      const todo = urls.filter(u => !known.has(u));
      if (!todo.length) { err.textContent = urls.length === 1 ? 'Dieses Rezept ist schon in eurer Sammlung.' : 'Alle Links sind schon in eurer Sammlung.'; return; }
      const pr = progress($('#rprog', body));
      btn.hidden = true; ta.disabled = true;
      const reset = () => { pr.hide(); btn.hidden = false; ta.disabled = false; };
      if (todo.length === 1) {
        try {
          pr.set(5, 'Verbindung wird aufgebaut …');
          pr.creep(65, 'Rezeptseite wird geladen …', 5000);
          const res = await db.importRecipeUrl(todo[0]);
          pr.set(72, 'Zutaten und Schritte werden ausgelesen …'); await sleep(200);
          const draft = parseImport(res);
          pr.set(88, res.image ? 'Bild wird übernommen …' : 'Einheitliches Layout wird erstellt …'); await sleep(200);
          pr.set(100, draft.found ? `Fertig – ${draft.groups.reduce((n, g) => n + g.items.length, 0)} Zutaten, ${draft.steps.length} Schritte` : 'Fertig'); await sleep(450);
          recipeEditor({ ...draft, id: db.uid(), isNew: true });
        } catch (ex) { err.textContent = recipeErrText(ex); reset(); }
        return;
      }
      // Mehrere Links: nacheinander übernehmen und direkt speichern
      let ok = 0, part = 0, fail = 0;
      const n = todo.length, span = 100 / n;
      for (const [i, u] of todo.entries()) {
        const base = i * span, lbl = `Rezept ${i + 1} von ${n}`;
        try {
          pr.set(base + span * 0.05, `${lbl}: Seite wird geladen …`);
          pr.creep(base + span * 0.6, `${lbl}: Seite wird geladen …`, 5000);
          const draft = parseImport(await db.importRecipeUrl(u));
          pr.set(base + span * 0.65, `${lbl}: wird ausgelesen …`);
          const saved = await persistRecipe({ ...draft, id: db.uid(), incomplete: !draft.found || !draft.steps.length }, null, (p, l) => pr.set(base + span * (0.65 + p / 100 * 0.35), `${lbl}: ${l}`));
          upsertLocal(saved); draft.found && draft.steps.length ? ok++ : part++;
        } catch (ex) {
          if (['setup', 'setup_fn', 'offline', 'local', 'auth'].includes(ex.message)) { err.textContent = recipeErrText(ex); break; }
          fail++;
        }
        pr.set(base + span, lbl);
      }
      if (ok + part) { pr.set(100, 'Fertig'); await sleep(350); }
      reset();
      if (ok + part) {
        closeSheet(); if (route.last === 'rezepte') renderRezepte(); else go('rezepte');
        toast(`${ok + part} Rezepte übernommen${part ? `, ${part} zum Ergänzen` : ''}${fail ? `, ${fail} ${fail === 1 ? 'Link ging' : 'Links gingen'} nicht` : ''}`);
      } else if (!err.textContent) err.textContent = 'Keiner der Links konnte gelesen werden.';
    };
  });
}

// PDF hochladen: Inhalt auslesen und als richtiges Rezept anlegen – das Original-PDF bleibt angehängt
async function pdfUploadSheet(file) {
  if (file.size > 15 * 1024 * 1024) { toast('Die Datei ist größer als 15 MB'); return; }
  openSheet(`<div class="sheet-grip"></div><div style="text-align:center;padding:24px 0 8px"><div class="r-empty-ic">${RICON.pdf}</div><b class="ellipsis" style="display:block">${esc(file.name)}</b><p class="small muted" style="margin:4px 0 18px">Zutaten, Schritte und Bild werden übernommen.</p></div>${progressHtml('pprog')}`);
  const pr = progress($('#pprog'));
  pr.set(2, 'PDF wird geöffnet …');
  const draft = await pdfToDraft(await file.arrayBuffer(), file.name, {}, pr);
  pr.set(100, draft.found ? `Fertig – ${draft.groups.reduce((n, g) => n + g.items.length, 0)} Zutaten, ${draft.steps.length} Schritte` : 'Fertig'); await sleep(450);
  recipeEditor({ ...draft, id: db.uid(), isNew: true, pdfFile: file });
}

// Gemeinsam für Upload und „Als Rezept übernehmen“
async function pdfToDraft(buf, name = '', base = {}, pr = null) {
  const guess = name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  let res = null;
  try { res = await parsePdf(buf, (p, l) => pr?.set(p, l)); } catch (e) { console.warn('PDF lesen', e); }
  const d = { ...newRecipe(), ...(res?.draft || {}), kind: 'recipe' };
  d.title ||= base.title || (guess.charAt(0).toUpperCase() + guess.slice(1));
  d.category ||= base.category || '';
  if (res?.image) d.image = res.image;
  d.found = !!(res?.draft?.found && (d.groups.length || d.steps.length));
  d.pdfNote = !res ? 'Das PDF konnte nicht gelesen werden.' : res.noText ? 'Das PDF enthält keinen lesbaren Text (wohl ein Scan oder Foto).' : !d.found ? 'Im PDF wurden keine Abschnitte „Zutaten“ oder „Zubereitung“ erkannt.' : '';
  return d;
}
function catDatalist() {
  const cats = [...new Set(allRecipes().map(r => r.category).filter(Boolean))];
  return `<datalist id="rcatlist">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>`;
}

// Bild hochladen (aus Import oder Fotoauswahl) und Rezept speichern
async function persistRecipe(r, prev = null, step = () => {}) {
  const out = { ...r };
  delete out.isNew; delete out.found; delete out.pdfNote; delete out.converted; delete out.ocrNote;
  if (out.pdfFile) {
    step(35, 'Original-PDF wird hochgeladen …');
    out.pdf = await db.uploadRecipeFile(out.owner, `${out.id}.pdf`, new Blob([out.pdfFile], { type: 'application/pdf' }));
    delete out.pdfFile;
  }
  if (out.image && String(out.image).startsWith('data:')) step(55, 'Bild wird verkleinert und hochgeladen …');
  out.by ||= db.activeProfile()?.name; out.createdAt ||= new Date().toISOString();
  if (out.image && String(out.image).startsWith('data:') && db.cloudEnabled) {
    const blob = await shrinkRecipeImage(out.image).catch(() => null);
    out.image = blob ? await db.uploadRecipeFile(out.owner, `${out.id}-${Date.now().toString(36)}.jpg`, blob) : null;
  } else if (out.image && String(out.image).startsWith('data:')) {
    const blob = await shrinkRecipeImage(out.image, 900).catch(() => null);
    out.image = blob ? await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); }) : null;
  }
  if (prev?.image && prev.image !== out.image) db.removeRecipeFile(prev.image);
  step(85, 'Rezept wird gespeichert …');
  return db.saveRecipe(out);
}

// ---------- Kochmodus ----------
// Vollbild, Bildschirm bleibt an, Schritte wie eine Story durchtippen (ohne ablaufende Zeit).
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator) { wakeLock = await navigator.wakeLock.request('screen'); }
    else { await wakeLock?.release(); wakeLock = null; }
  } catch { /* nicht unterstützt oder Energiesparmodus */ }
}
function cookMode(r, factor = 1) {
  const slides = [
    { kind: 'ingr' },
    ...r.steps.map((s, i) => ({ kind: 'step', i, s })),
    ...(r.remark || r.tip ? [{ kind: 'end' }] : []),
  ];
  const ctxs = stepGroups(r.steps, r.groups);
  let cur = 0, timer = null;
  const el = document.createElement('div');
  el.className = 'cook'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Kochmodus: ${r.title}`);
  document.body.appendChild(el); document.body.classList.add('cooking');
  const minsIn = t => { const m = String(t).match(/(\d+)(?:\s*[–-]\s*(\d+))?\s*(?:min|minuten)\b/i); return m ? +(m[2] || m[1]) : null; };
  const slideHtml = sl => {
    if (sl.kind === 'ingr') return `<p class="cook-eyebrow">Zutaten${factor !== 1 ? ' · umgerechnet' : ''}</p><h2 class="cook-title">${esc(r.title)}</h2><div class="r-ingr cook-ingr">${ingrHtml(r, factor)}</div>`;
    if (sl.kind === 'end') return `<p class="cook-eyebrow">Zum Schluss</p>${r.remark ? `<div class="r-remark"><b>Anmerkung</b> · ${esc(r.remark)}</div>` : ''}${r.tip ? `<div class="r-tip"><b>Kleiner Tipp</b> · ${esc(r.tip)}</div>` : ''}<p class="cook-done">Guten Appetit!</p>`;
    const m = minsIn(`${sl.s.title} ${sl.s.text}`);
    return `<p class="cook-eyebrow">Schritt ${sl.i + 1} von ${r.steps.length}${ctxs[sl.i] >= 0 && r.groups[ctxs[sl.i]]?.name ? ` · ${esc(r.groups[ctxs[sl.i]].name)}` : ''}</p><div class="cook-no">${String(sl.i + 1).padStart(2, '0')}</div>
      ${sl.s.title ? `<h2 class="cook-title">${esc(sl.s.title.replace(/[:.]$/, ''))}</h2>` : ''}<p class="cook-text">${stepWithAmounts(sl.s.text, r.groups, factor, ctxs[sl.i])}</p>
      ${m ? `<button class="cook-timer" data-min="${m}">${ICON.clock} <span>${m} Min. Timer</span></button>` : ''}`;
  };
  const stopTimer = () => { clearInterval(timer); timer = null; };
  const draw = () => {
    stopTimer();
    el.innerHTML = `<div class="cook-bars">${slides.map((_, i) => `<i class="${i < cur ? 'done' : i === cur ? 'cur' : ''}"></i>`).join('')}</div>
      <div class="cook-top"><span class="small muted">${ICON.cook} Bildschirm bleibt an</span><button class="icon-btn" id="cookx" aria-label="Kochmodus beenden">${ICON.x}</button></div>
      <div class="cook-body">${slideHtml(slides[cur])}</div>
      <div class="cook-nav"><span>${cur ? '‹ zurück' : ''}</span><span>${cur < slides.length - 1 ? 'weiter ›' : 'fertig ✓'}</span></div>`;
    $('#cookx', el).onclick = ev => { ev.stopPropagation(); close(); };
    $('.cook-timer', el)?.addEventListener('click', ev => {
      ev.stopPropagation();
      const b = ev.currentTarget; if (timer) { stopTimer(); b.classList.remove('on'); b.querySelector('span').textContent = `${b.dataset.min} Min. Timer`; return; }
      const end = Date.now() + b.dataset.min * 60000; b.classList.add('on');
      const tick = () => {
        const left = Math.max(0, Math.round((end - Date.now()) / 1000));
        b.querySelector('span').textContent = left ? `${fmtSec(left)} · antippen zum Stoppen` : 'Zeit ist um!';
        if (!left) { stopTimer(); b.classList.add('over'); navigator.vibrate?.([300, 150, 300, 150, 300]); }
      };
      tick(); timer = setInterval(tick, 1000);
    });
  };
  const go2 = d => { const n = cur + d; if (n < 0) return; if (n >= slides.length) { close(); return; } cur = n; draw(); };
  el.addEventListener('click', ev => { if (ev.target.closest('button')) return; go2(ev.clientX < window.innerWidth * 0.33 ? -1 : 1); });
  let sx = null;
  el.addEventListener('touchstart', ev => { sx = ev.touches[0].clientX; }, { passive: true });
  el.addEventListener('touchend', ev => { if (sx === null) return; const dx = ev.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) { ev.preventDefault(); go2(dx < 0 ? 1 : -1); } });
  const onKey = ev => { if (ev.key === 'ArrowRight' || ev.key === ' ') go2(1); else if (ev.key === 'ArrowLeft') go2(-1); else if (ev.key === 'Escape') close(); };
  const onVis = () => { if (document.visibilityState === 'visible' && el.isConnected) keepAwake(true); };
  document.addEventListener('keydown', onKey); document.addEventListener('visibilitychange', onVis);
  function close() { stopTimer(); keepAwake(false); el.remove(); document.body.classList.remove('cooking'); document.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis); }
  keepAwake(true);
  draw();
}

function recipeEditor(r) {
  const prev = allRecipes().find(x => x.id === r.id) || null;
  const d = { ...normalizeRecipe(r) };
  const pdf = d.kind === 'pdf';
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg" style="margin:0">${prev ? 'Rezept bearbeiten' : 'Neues Rezept'}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    ${d.ocrNote ? `<div class="info-box" style="margin-bottom:12px">${esc(d.ocrNote)}</div>` : ''}
    ${d.pdfNote ? `<div class="info-box" style="margin-bottom:12px">${esc(d.pdfNote)} Titel und Original-PDF sind übernommen – Zutaten und Schritte kannst du hier eintragen.</div>` : ''}
    ${d.pdfFile && d.found ? '<p class="small muted" style="margin:-4px 0 12px">Aus dem PDF übernommen – bitte kurz prüfen und speichern. Das Original-PDF wird mitgespeichert.</p>' : ''}
    ${d.isNew && d.found === false && !d.pdfNote && !d.ocrNote ? '<div class="info-box" style="margin-bottom:12px">Auf der Seite wurden keine strukturierten Rezeptdaten gefunden. Titel und Link sind übernommen – Zutaten und Schritte kannst du ergänzen oder später nachtragen.</div>' : ''}
    ${d.isNew && d.found && !d.pdfFile && !d.ocrNote ? '<p class="small muted" style="margin:-4px 0 12px">Übernommen – bitte kurz prüfen und speichern.</p>' : ''}
    <div class="field"><label for="et">Titel</label><input id="et" class="input" value="${esc(d.title)}" maxlength="120"></div>
    ${pdf ? '' : `<div class="field"><label for="es">Untertitel (optional)</label><input id="es" class="input" value="${esc(d.subtitle)}" placeholder="z. B. mit Süßkartoffeln & Zwiebel-Jus" maxlength="120"></div>`}
    <div class="field"><label for="ec">Kategorie (optional)</label><input id="ec" class="input" value="${esc(d.category)}" placeholder="z. B. Hausmannskost · Niederländisch" maxlength="80" list="rcatlist">${catDatalist()}</div>
    ${pdf ? '' : `
    <div class="field"><label for="ei">Kurzbeschreibung</label><textarea id="ei" class="input textarea" rows="3">${esc(d.intro)}</textarea></div>
    <div class="field"><label>Bild</label>
      <div class="r-edimg" id="eimg">${d.image ? '' : `<span class="muted small">Kein Bild</span>`}</div>
      <div class="row" style="gap:8px;margin-top:8px"><label class="btn btn-sm btn-ghost">Foto wählen<input type="file" id="eimgin" accept="image/*" hidden></label>${d.image ? '<button class="btn btn-sm btn-ghost" id="eimgdel">Entfernen</button>' : ''}</div></div>
    <div class="r-edfacts">
      <div class="field"><label for="ey">Portionen</label><input id="ey" class="input" value="${esc(d.servings)}" placeholder="3–4"></div>
      <div class="field"><label for="ep">Vorbereitung</label><input id="ep" class="input" value="${esc(d.prep)}" placeholder="25 Min."></div>
      <div class="field"><label for="ek">Kochzeit</label><input id="ek" class="input" value="${esc(d.cook)}" placeholder="45 Min."></div>
      <div class="field"><label for="eg">Gesamt</label><input id="eg" class="input" value="${esc(d.total)}" placeholder="ca. 70 Min."></div>
    </div>
    <div class="field"><label for="ez">Zutaten</label><textarea id="ez" class="input textarea" rows="8" placeholder="Für den Stampf:&#10;500 g Kartoffeln&#10;400 g Süßkartoffeln&#10;&#10;Für die Soße:&#10;2 Zwiebeln">${esc(groupsToText(d.groups))}</textarea><span class="tiny-hint">Eine Zutat pro Zeile. Zeilen mit Doppelpunkt am Ende werden zu Überschriften („Für die Soße:“).</span></div>
    <div class="field"><label for="ez2">Zubereitung</label><textarea id="ez2" class="input textarea" rows="8" placeholder="Zwiebeln karamellisieren: Öl erhitzen und die Zwiebeln 15 Minuten braten.">${esc(stepsToText(d.steps))}</textarea><span class="tiny-hint">Ein Schritt pro Zeile. Optional mit kurzem Titel vor einem Doppelpunkt – er wird fett gedruckt.</span></div>
    <div class="field"><label>Ernährung</label>
      <div class="chip-row wrap" id="ediet">${[['', `Automatisch${recipeDiet({ ...d, diet: '' }) ? ` (${DIETS[recipeDiet({ ...d, diet: '' })]})` : ''}`], ...Object.entries(DIETS)].map(([v, l]) => `<button type="button" class="chip ${(d.diet || '') === v ? 'on' : ''}" data-diet="${v}">${esc(l)}</button>`).join('')}</div>
      <div class="chip-row wrap" style="margin-top:8px"><button type="button" class="chip ${d.glutenfree ? 'on' : ''}" data-flag="glutenfree">Glutenfrei</button><button type="button" class="chip ${d.lactosefree ? 'on' : ''}" data-flag="lactosefree">Laktosefrei</button></div>
      <span class="tiny-hint">„Automatisch“ erkennt vegan/vegetarisch/Fisch/Fleisch an den Zutaten. Zwiebeln, Knoblauch, Nüsse usw. erkennt die App ebenfalls selbst.</span></div>
    <div class="field"><label for="erem">Anmerkung (optional)</label><textarea id="erem" class="input textarea" rows="2" placeholder="z. B. Varianten oder Hinweise des Rezeptautors">${esc(d.remark)}</textarea></div>
    <div class="field"><label for="etip">Kleiner Tipp (optional)</label><textarea id="etip" class="input textarea" rows="2">${esc(d.tip)}</textarea></div>
    <div class="field"><label for="en">Hinweis / Quelle (optional)</label><textarea id="en" class="input textarea" rows="2">${esc(d.note)}</textarea></div>`}
    <div class="err" id="eerr"></div>
    ${progressHtml('eprog')}
    <button class="btn btn-lime btn-block" id="esave">Speichern</button>`, body => {
    const showImg = async () => { const el = $('#eimg', body); if (!el) return; if (!d.image) { el.style.backgroundImage = ''; el.innerHTML = '<span class="muted small">Kein Bild</span>'; return; } el.innerHTML = ''; try { el.style.backgroundImage = `url("${await db.recipeFileUrl(d.image)}")`; } catch { /* kein Vorschaubild */ } };
    showImg();
    $('#eimgin', body)?.addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const fr = new FileReader(); fr.onload = () => { d.image = fr.result; showImg(); }; fr.readAsDataURL(f); });
    $('#eimgdel', body)?.addEventListener('click', e => { d.image = null; e.currentTarget.remove(); showImg(); });
    $$('[data-diet]', body).forEach(b => b.onclick = () => { d.diet = b.dataset.diet || undefined; if (!d.diet) delete d.diet; $$('[data-diet]', body).forEach(x => x.classList.toggle('on', x === b)); });
    $$('[data-flag]', body).forEach(b => b.onclick = () => { const k = b.dataset.flag; d[k] = !d[k]; if (!d[k]) delete d[k]; b.classList.toggle('on', !!d[k]); });
    $('#esave', body).onclick = async e => {
      const val = id => $(id, body)?.value.trim() ?? '';
      d.title = val('#et'); d.category = val('#ec');
      if (!d.title) { $('#eerr', body).textContent = 'Gib einen Titel ein.'; $('#et', body).focus(); return; }
      if (!pdf) Object.assign(d, { subtitle: val('#es'), intro: val('#ei'), servings: val('#ey'), prep: val('#ep'), cook: val('#ek'), total: val('#eg'), groups: textToGroups($('#ez', body).value), steps: textToSteps($('#ez2', body).value), tip: val('#etip'), remark: val('#erem'), note: val('#en') });
      if (d.groups?.length && d.steps?.length) delete d.incomplete;
      const btn = e.currentTarget; btn.hidden = true;
      const pr = progress($('#eprog', body)); pr.set(10, 'Rezept wird vorbereitet …');
      try {
        const saved = await persistRecipe(d, prev, (p, l) => pr.set(p, l));
        pr.set(100, 'Gespeichert'); await sleep(300);
        upsertLocal(saved); toast('Rezept gespeichert');
        if (route.last !== 'rezepte') { route.after = () => recipeSheet(saved.id); go('rezepte'); }
        else { renderRezepte(); recipeSheet(saved.id); }
      } catch (err) { $('#eerr', body).textContent = recipeErrText(err); pr.hide(); btn.hidden = false; }
    };
  });
}

// ---------- Listen: Wünsche, Dates & Bucket-List, Filme & Serien ----------
// Jede Person hat eigene Listen (in den Profil-Einstellungen, wird mit dem Konto abgeglichen).
// Geteilt wird über die Partner-Zusammenfassung: pro Liste an/aus, einzelne Einträge können privat bleiben.
// „Besorgt“-Markierungen bei den Wünschen der anderen Person werden nie geteilt.
const LISTS = [
  { k: 'wish', label: 'Wünsche', title: 'Wunschliste', add: 'Was wünschst du dir?', done: 'Bekommen', note: 'z. B. Größe M, Farbe Blau, Preis', empty: 'Sammle hier Geschenkideen für dich – mit Link oder Notiz, z. B. Größe oder Farbe.' },
  { k: 'date', label: 'Dates', title: 'Dates & Bucket-List', add: 'Neue Idee, z. B. Picknick am See', done: 'Erledigt', note: 'z. B. Ort, Kosten, beste Jahreszeit', empty: 'Ideen für gemeinsame Abende und Ausflüge – und Dinge, die ihr einmal im Leben machen wollt.' },
  { k: 'watch', label: 'Filme', title: 'Filme & Serien', add: 'Titel hinzufügen', done: 'Gesehen', note: 'z. B. Netflix, empfohlen von …', empty: 'Alles, was ihr noch schauen wollt.' },
];
const LIST_KINDS = { date: [['date', 'Date-Idee'], ['bucket', 'Bucket-List']], watch: [['film', 'Film'], ['serie', 'Serie']] };
const kindLabel = (k, v) => (LIST_KINDS[k] || []).find(x => x[0] === v)?.[1] || '';
const listsEnabled = () => db.setting('listsOn') !== false;
const myLists = () => ({ wish: [], date: [], watch: [], ...(db.setting('myLists') || {}) });
const saveLists = l => db.setSetting('myLists', l);
// Wer sieht meine Liste k / wer teilt seine Liste k mit mir (Freigaben pro Person)
const listViewers = k => conns().filter(c => grants(c, 'lists', k));
const listSharers = k => conns().filter(c => granted(c, 'lists', k) && c.data?.lists?.[k]);
const theirListItems = k => listSharers(k).flatMap(c => c.data.lists[k].map(x => ({ ...x, by: connName(c), byInit: connInitial(c) })));
// Eine Freigabe ändern und speichern
async function setPerm(c, change) {
  const next = JSON.parse(JSON.stringify(c.mine || {})); delete next.migrated; change(next);
  await db.permSet(c.id, next); c.mine = next; saveConnCache(); publishNow();
}
const giftMarks = () => db.setting('giftMarks') || {};
const safeUrl = u => /^https?:\/\/[^\s"'<>]+$/i.test(u || '') ? u : '';
const linkHost = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
let listTab = null;


const LIST_TABS = () => [...LISTS.map(l => [l.k, l.label]), ['money', 'Ausgaben']];
const listSeg = tab => `<div class="seg plan-seg" style="margin-bottom:12px">${LIST_TABS().map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-lt="${k}">${l}</button>`).join('')}</div>`;
const bindListSeg = () => $$('[data-lt]').forEach(b => b.onclick = () => { listTab = b.dataset.lt; prefs.listTab = listTab; savePrefs(); renderListen(); });

function renderListen() {
  const want = listTab || prefs.listTab;
  const tab = LIST_TABS().some(([k]) => k === want) ? want : 'wish';
  if (tab === 'money') return renderMoney();
  const L = LISTS.find(l => l.k === tab);
  const mine = myLists()[L.k];
  const paired = isPaired(), viewers = listViewers(L.k), shareOn = viewers.length > 0, vNames = namesOf(viewers);
  const theirs = theirListItems(L.k).filter(x => !x.done);
  const marks = giftMarks();
  const open = mine.filter(x => !x.done), done = mine.filter(x => x.done);
  const sub = x => [kindLabel(L.k, x.kind), x.note, linkHost(x.link)].filter(Boolean).map(esc).join(' · ');
  const linkBtn = x => safeUrl(x.link) ? `<a class="icon-btn li-link" href="${esc(x.link)}" target="_blank" rel="noopener" aria-label="Link öffnen">↗</a>` : '';
  const myRow = x => `<div class="li-row ${x.done ? 'done' : ''}">
      <button class="li-check ${x.done ? 'on' : ''}" data-ldone="${x.id}" aria-pressed="${!!x.done}" aria-label="${L.done}: ${esc(x.text)}">${ICON.check}</button>
      <button class="li-main" data-ledit="${x.id}"><b>${esc(x.text)}</b><span class="small muted">${sub(x)}${paired && shareOn && x.priv ? `${sub(x) ? ' · ' : ''}privat` : ''}</span></button>
      ${linkBtn(x)}</div>`;
  const theirRow = x => `<div class="li-row">
      ${L.k === 'wish' ? '' : `<span class="li-check other" title="von ${esc(x.by)}">${esc(x.byInit)}</span>`}
      <div class="li-main"><b>${esc(x.text)}</b><span class="small muted">${sub(x)}</span></div>
      ${linkBtn(x)}
      ${L.k === 'wish' ? `<button class="li-gift ${marks[x.id] ? 'on' : ''}" data-gift="${esc(x.id)}" aria-pressed="${!!marks[x.id]}">${marks[x.id] ? '✓ Besorgt' : 'Besorgt?'}</button>` : ''}</div>`;
  const together = L.k !== 'wish';
  const randomPool = L.k === 'date' ? [...open, ...theirs] : [];

  view.innerHTML = `
    ${topBar(L.title, paired ? (shareOn ? `Geteilt mit ${esc(vNames)}` : 'Privat – nur für dich') : 'Nur für dich')}
    ${listSeg(tab)}
    ${paired ? `<button class="list-share" id="lshare">${shareOn ? ICON.users : ICON.lock}<span>${shareOn ? `<b>Geteilt mit ${esc(vNames)}</b> · private Einträge ausgenommen` : `<b>Privat</b> · niemand sonst sieht diese Liste`}</span><span class="muted" style="margin-left:auto">›</span></button>` : ''}
    <form class="list-add" id="ladd"><input class="input" id="lin" placeholder="${esc(L.add)}" maxlength="120" autocomplete="off" enterkeyhint="done"><button class="btn btn-lime" aria-label="Hinzufügen">${ICON.plus}</button></form>
    ${randomPool.length >= 2 ? '<button class="btn btn-ghost btn-block" id="lrand" style="margin-bottom:14px">🎲 Zufällige Idee</button>' : ''}
    ${open.length || (together && theirs.length) ? `<div class="card li-card">${open.map(myRow).join('')}${together ? theirs.map(theirRow).join('') : ''}</div>`
      : `<div class="info-box">${L.empty}</div>`}
    ${done.length ? `<details class="li-done"><summary>${L.done} (${done.length}) ›</summary><div class="card li-card">${done.map(myRow).join('')}</div></details>` : ''}
    ${!together ? listSharers('wish').map(c => { const w = theirs.filter(x => x.by === connName(c)); return w.length ? `<div class="section"><div class="section-head"><h2 class="h-display h-md">Wünsche von ${esc(connName(c))}</h2></div>
      <div class="card li-card">${w.map(theirRow).join('')}</div>
      <p class="tiny-hint">Was du als besorgt markierst, sieht ${esc(connName(c))} nicht.</p></div>` : ''; }).join('') : ''}
    ${!paired && db.cloudEnabled ? '<p class="tiny-hint section">Verbinde dich in den Einstellungen mit anderen, um Listen zu teilen.</p>' : ''}`;
  bindTop(); bindListSeg();
  $('#lshare')?.addEventListener('click', listShareSheet);
  $('#ladd').onsubmit = e => {
    e.preventDefault();
    const text = $('#lin').value.trim(); if (!text) return;
    const all = myLists();
    all[L.k] = [{ id: db.uid(), text, at: new Date().toISOString(), ...(LIST_KINDS[L.k] ? { kind: LIST_KINDS[L.k][0][0] } : {}) }, ...all[L.k]];
    saveLists(all); renderListen(); $('#lin').focus();
    toast('Hinzugefügt – antippen für Notiz oder Link');
  };
  $$('[data-ldone]').forEach(b => b.onclick = () => {
    const all = myLists(); const x = all[L.k].find(i => i.id === b.dataset.ldone); if (!x) return;
    x.done = !x.done; if (x.done) x.doneAt = new Date().toISOString(); else delete x.doneAt;
    saveLists(all); navigator.vibrate?.(15); renderListen();
  });
  $$('[data-ledit]').forEach(b => b.onclick = () => listItemSheet(L.k, b.dataset.ledit));
  $$('[data-gift]').forEach(b => b.onclick = () => {
    const m = { ...giftMarks() }; if (m[b.dataset.gift]) delete m[b.dataset.gift]; else m[b.dataset.gift] = todayKey();
    db.setSetting('giftMarks', m); renderListen();
  });
  $('#lrand')?.addEventListener('click', () => randomIdeaSheet(randomPool));
  // Neue Einträge der anderen Person nachladen (höchstens einmal pro Minute)
  const before = JSON.stringify(theirListItems(L.k));
  refreshPartner().then(() => { if (route.last === 'listen' && $('#sheet').hidden && !$('#lin')?.value && JSON.stringify(theirListItems(L.k)) !== before) renderListen(); });
}

function listItemSheet(k, id) {
  const L = LISTS.find(l => l.k === k);
  const orig = myLists()[k].find(x => x.id === id); if (!orig) return;
  let kind = orig.kind;
  const paired = isPaired(), viewers = listViewers(k), pName = namesOf(viewers);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg">${L.label === 'Wünsche' ? 'Wunsch' : 'Eintrag'}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <div class="field"><label for="liText">Titel</label><input id="liText" class="input" value="${esc(orig.text)}" maxlength="120" autocomplete="off"></div>
    ${LIST_KINDS[k] ? `<div class="chip-row" style="margin:-4px 0 14px">${LIST_KINDS[k].map(([v, l]) => `<button type="button" class="chip ${kind === v ? 'on' : ''}" data-kind="${v}">${l}</button>`).join('')}</div>` : ''}
    <div class="field"><label for="liNote">Notiz</label><textarea id="liNote" class="input" rows="2" maxlength="300" placeholder="${esc(L.note)}">${esc(orig.note || '')}</textarea></div>
    <div class="field"><label for="liLink">Link</label><input id="liLink" class="input" type="url" inputmode="url" value="${esc(orig.link || '')}" placeholder="https://…" autocomplete="off"></div>
    ${paired ? (viewers.length ? `<button class="toggle-row" id="liShare" aria-pressed="${!orig.priv}"><span><b>Mit ${esc(pName)} teilen</b><span class="small muted" style="display:block">aus = nur du siehst diesen Eintrag</span></span><span class="switch ${orig.priv ? '' : 'on'}"></span></button>`
      : `<p class="small muted">Diese Liste ist privat – niemand sonst sieht sie.</p>`) : ''}
    <div class="err" id="liErr"></div>
    <button class="btn btn-lime btn-block section" id="liSave">Speichern</button>
    <button class="btn btn-block btn-danger" id="liDel" style="background:transparent;margin-top:8px">Löschen</button>`, body => {
    let priv = !!orig.priv;
    $$('[data-kind]', body).forEach(b => b.onclick = () => { kind = b.dataset.kind; $$('[data-kind]', body).forEach(x => x.classList.toggle('on', x === b)); });
    $('#liShare', body)?.addEventListener('click', e => { priv = !priv; const t = e.currentTarget; t.setAttribute('aria-pressed', !priv); $('.switch', t).classList.toggle('on', !priv); });
    $('#liSave', body).onclick = () => {
      const text = $('#liText', body).value.trim();
      if (!text) { $('#liErr', body).textContent = 'Gib einen Titel ein.'; return; }
      let link = $('#liLink', body).value.trim();
      if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
      if (link && !safeUrl(link)) { $('#liErr', body).textContent = 'Der Link sieht nicht richtig aus.'; return; }
      const all = myLists(); const x = all[k].find(i => i.id === id); if (!x) return;
      Object.assign(x, { text, note: $('#liNote', body).value.trim() || undefined, link: link || undefined, ...(kind ? { kind } : {}) });
      if (priv) x.priv = true; else delete x.priv;
      saveLists(all); closeSheet(); renderListen();
    };
    $('#liDel', body).onclick = () => {
      if (!confirm(`„${orig.text}“ löschen?`)) return;
      const all = myLists(); all[k] = all[k].filter(i => i.id !== id); saveLists(all); closeSheet(); renderListen();
    };
  });
}

// Wer sieht diese Liste? Pro verbundener Person an/aus (gleiche Freigabe wie in Einstellungen → Verbindungen)
function listShareSheet() {
  const k = LIST_TABS().some(([x]) => x === (listTab || prefs.listTab)) ? (listTab || prefs.listTab) : 'wish';
  const L = LISTS.find(l => l.k === k) || LISTS[0];
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:8px"><h2 class="h-display h-lg">${L.title} teilen</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="small muted" style="margin:0 0 14px">Wähle, wer diese Liste sieht. Einzelne Einträge kannst du beim Bearbeiten trotzdem privat halten.</p>
    <div class="stack">${conns().map(c => { const on = grants(c, 'lists', L.k); return `<button class="toggle-row" data-lsh="${esc(c.id)}" aria-pressed="${on}"><span class="conn-row"><span class="avatar conn-av" style="background:${esc(c.data?.color || 'var(--card-2)')}">${esc(connInitial(c))}</span><b>${esc(connName(c))}</b></span><span class="switch ${on ? 'on' : ''}"></span></button>`; }).join('')}</div>
    ${L.k === 'wish' ? '<p class="tiny-hint">Was andere bei deinen Wünschen als besorgt markieren, siehst du nie – und umgekehrt.</p>' : ''}
    <button class="btn btn-lime btn-block section" data-close>Fertig</button>`, body => {
    $$('[data-lsh]', body).forEach(b => b.onclick = async () => {
      const c = connById(b.dataset.lsh); if (!c) return;
      const on = !grants(c, 'lists', L.k); b.disabled = true;
      try { await setPerm(c, p => { p.lists = { ...(p.lists || {}), [L.k]: on }; }); renderListen(); listShareSheet(); }
      catch (e) { b.disabled = false; toast(partnerErr(e)); }
    });
  });
}
function randomIdeaSheet(pool) {
  const x = pool[Math.floor(Math.random() * pool.length)];
  openSheet(`<div class="sheet-grip"></div>
    <p class="eyebrow">Wie wär's mit …</p>
    <h2 class="h-display h-xl" style="margin:6px 0 10px">${esc(x.text)}</h2>
    ${x.note ? `<p class="muted">${esc(x.note)}</p>` : ''}
    ${safeUrl(x.link) ? `<a class="small lime" href="${esc(x.link)}" target="_blank" rel="noopener">${esc(linkHost(x.link))} ↗</a>` : ''}
    <div class="row section" style="gap:10px"><button class="btn btn-ghost" id="rnNext" style="flex:1">🎲 Noch eine</button><button class="btn btn-lime" data-close style="flex:1">Gute Idee</button></div>`, body => {
    $('#rnNext', body).onclick = () => randomIdeaSheet(pool.length > 1 ? pool.filter(y => y !== x) : pool);
  });
}

// ---------- Ausgaben zu zweit (unter Listen) ----------
// Rechenlogik in expenses.js. Eigene Einträge und Gruppen liegen in den Profil-Einstellungen;
// die der verbundenen Person kommen aus der Partner-Zusammenfassung (exp, groups).
let moneyGroup = 'all';
const myExpenses = () => db.setting('expenses') || [];
const saveExpenses = l => db.setSetting('expenses', l);
const myGroups = () => db.setting('expGroups') || [];
// Ausgaben laufen pro Person: eigene Bilanz und eigene Gruppen mit jeder Person, der „Ausgaben“ freigegeben ist
let moneyWith = null;
const moneyPeople = () => conns().filter(c => grants(c, 'money') || granted(c, 'money'));
function moneyPerson() { const ps = moneyPeople(); return ps.find(c => c.id === (moneyWith || prefs.moneyWith)) || ps[0] || null; }
const moneyP = () => { const c = moneyPerson(); return c ? connName(c) : 'Partner'; };
const withId = () => moneyPerson()?.id || null;
const isWith = (x, wid) => wid ? x.with === wid : !x.with;
function moneyData() {
  const c = moneyPerson(), wid = c?.id || null;
  const pd = c && granted(c, 'money') ? (c.data || {}) : {};
  const list = mergeExpenses(myExpenses().filter(e => isWith(e, wid)), pd.exp || []);
  const seen = new Set(); const groups = [{ id: '', name: 'Allgemein', own: true }];
  for (const [g, own] of [...myGroups().filter(g => isWith(g, wid)).map(g => [g, true]), ...(pd.groups || []).map(g => [g, false])]) if (!seen.has(g.id)) { seen.add(g.id); groups.push({ ...g, own }); }
  // Einträge, deren Gruppe es nicht mehr gibt, zählen zu „Allgemein“
  for (const e of list) if (e.group && !seen.has(e.group)) e.group = '';
  return { list, groups, bal: balances(list) };
}
const groupName = (groups, id) => groups.find(g => g.id === (id || ''))?.name || 'Allgemein';
const signedEur = c => `${c > 0 ? '+' : c < 0 ? '−' : ''}${fmtEur(Math.abs(c))}`;

function renderMoney() {
  const mp = moneyPerson(), people = moneyPeople(), P = moneyP(), paired = !!mp;
  const { list, groups, bal } = moneyData();
  if (moneyGroup !== 'all' && !groups.some(g => g.id === moneyGroup)) moneyGroup = 'all';
  const scopeBal = moneyGroup === 'all' ? bal.total : (bal.by[moneyGroup] || 0);
  const shown = moneyGroup === 'all' ? list : list.filter(e => (e.group || '') === moneyGroup);
  const balTxt = c => c > 0 ? `${esc(P)} schuldet dir <b>${fmtEur(c)}</b>` : c < 0 ? `Du schuldest ${esc(P)} <b>${fmtEur(-c)}</b>` : 'Alles ausgeglichen';
  const used = groups.filter(g => list.some(e => (e.group || '') === g.id));
  const curGroup = groups.find(g => g.id === moneyGroup);
  let month = '';
  const rows = shown.map(e => {
    const m = new Date(e.date + 'T12:00:00').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
    const head = m !== month ? `<p class="eyebrow money-month">${m}</p>` : ''; month = m;
    const who = e.settle ? (e.paidByMe ? `Du hast ${esc(P)} ${fmtEur(e.amount)} gegeben` : `${esc(P)} hat dir ${fmtEur(e.amount)} gegeben`)
      : `${e.paidByMe ? 'Du hast' : `${esc(P)} hat`} ${fmtEur(e.amount)} bezahlt`;
    const right = e.settle ? '<span class="small muted">Ausgleich</span>'
      : e.net > 0 ? `<span class="money-pos">du bekommst<b>${fmtEur(e.net)}</b></span>` : e.net < 0 ? `<span class="money-neg">du schuldest<b>${fmtEur(-e.net)}</b></span>` : '<span class="small muted">nicht geteilt</span>';
    return `${head}<button class="money-row ${e.settle ? 'settle' : ''}" data-exp="${esc(e.id)}" data-own="${e.own ? 1 : ''}">
      <span class="money-date"><b>${new Date(e.date + 'T12:00:00').getDate()}.</b>${e.own ? '' : `<i title="angelegt von ${esc(P)}">${esc(P[0]?.toUpperCase() || '?')}</i>`}</span>
      <span class="money-txt"><b>${esc(e.settle ? 'Ausgleich' : e.desc)}</b><span class="small muted">${who}${moneyGroup === 'all' && e.group ? ` · ${esc(groupName(groups, e.group))}` : ''}</span></span>
      ${right}</button>`;
  }).join('');

  view.innerHTML = `
    ${topBar('Ausgaben', paired ? `Bilanz mit ${esc(P)}` : 'Zu zweit Kosten teilen')}
    ${listSeg('money')}
    ${people.length > 1 ? `<div class="chip-row money-people">${people.map(c => `<button class="chip ${c === mp ? 'on' : ''}" data-mw="${esc(c.id)}"><span class="avatar conn-av sm" style="background:${esc(c.data?.color || 'var(--card-2)')}">${esc(connInitial(c))}</span>${esc(connName(c))}</button>`).join('')}</div>` : ''}
    <div class="card money-hero ${scopeBal > 0 ? 'pos' : scopeBal < 0 ? 'neg' : ''}">
      <p class="eyebrow">${moneyGroup === 'all' ? 'Bilanz gesamt' : `Bilanz · ${esc(curGroup.name)}`}</p>
      <div class="money-total">${balTxt(scopeBal)}</div>
      ${moneyGroup === 'all' && used.length > 1 ? `<div class="money-groups">${used.map(g => `<button data-mg="${esc(g.id)}"><span>${esc(g.name)}</span><b class="${(bal.by[g.id] || 0) > 0 ? 'money-pos' : (bal.by[g.id] || 0) < 0 ? 'money-neg' : 'muted'}">${signedEur(bal.by[g.id] || 0)}</b></button>`).join('')}</div>` : ''}
    </div>
    <div class="chip-row money-chips">${[{ id: 'all', name: 'Alle' }, ...groups].map(g => `<button class="chip ${moneyGroup === g.id ? 'on' : ''}" data-mg="${esc(g.id)}">${esc(g.name)}</button>`).join('')}<button class="chip" id="mgNew">${ICON.plus} Gruppe</button></div>
    <div class="row" style="gap:10px;margin-bottom:14px">
      <button class="btn btn-lime" id="expAdd" style="flex:1">${ICON.plus} Ausgabe</button>
      ${scopeBal ? '<button class="btn btn-ghost" id="expSettle" style="flex:1">Ausgleichen</button>' : ''}
    </div>
    ${moneyGroup !== 'all' && moneyGroup !== '' ? `<button class="link-btn small muted" id="mgEdit" style="margin:-4px 0 12px">${ICON.edit} Gruppe „${esc(curGroup.name)}“ bearbeiten</button>` : ''}
    ${shown.length ? `<div class="card li-card">${rows}</div>` : `<div class="info-box">${moneyGroup === 'all' ? `Trag hier ein, was ihr füreinander bezahlt habt. Die App rechnet aus, wer wem wie viel schuldet. Für Bereiche wie Garten oder Urlaub kannst du eigene Gruppen anlegen.` : 'In dieser Gruppe gibt es noch keine Einträge.'}</div>`}
    ${!paired && db.cloudEnabled ? `<p class="tiny-hint section">${isPaired() ? 'Gib unter Einstellungen → Verbindungen bei einer Person „Ausgaben“ frei – dann habt ihr eine gemeinsame Bilanz.' : 'Verbinde dich in den Einstellungen mit jemandem und gib „Ausgaben“ frei – dann seht ihr beide dieselben Ausgaben und dieselbe Bilanz.'}</p>` : ''}${paired && !grants(mp, 'money') ? `<p class="tiny-hint section">${esc(P)} sieht deine Einträge erst, wenn du „Ausgaben“ für ${esc(P)} freigibst.</p>` : ''}${paired && !granted(mp, 'money') ? `<p class="tiny-hint section">${esc(P)} hat „Ausgaben“ für dich noch nicht freigegeben – du siehst nur deine eigenen Einträge.</p>` : ''}
    ${paired ? `<p class="tiny-hint section">Einträge von ${esc(P)} sind mit „${esc(P[0]?.toUpperCase() || '?')}“ markiert und können nur von ${esc(P)} geändert werden.</p>` : ''}`;
  bindTop(); bindListSeg();
  $$('[data-mg]').forEach(b => b.onclick = () => { moneyGroup = b.dataset.mg; renderMoney(); });
  $$('[data-mw]').forEach(b => b.onclick = () => { moneyWith = b.dataset.mw; prefs.moneyWith = moneyWith; savePrefs(); moneyGroup = 'all'; renderMoney(); });
  $('#mgNew').onclick = () => groupSheet(null);
  $('#mgEdit')?.addEventListener('click', () => groupSheet(curGroup));
  $('#expAdd').onclick = () => expenseSheet(null);
  $('#expSettle')?.addEventListener('click', () => settleSheet());
  $$('[data-exp]').forEach(b => b.onclick = () => {
    if (b.dataset.own) return expenseSheet(myExpenses().find(e => e.id === b.dataset.exp) || null);
    toast(`Angelegt von ${P} – nur ${P} kann das ändern`);
  });
  const snap = () => JSON.stringify(moneyPeople().map(c => [c.id, c.data?.exp, c.data?.groups]));
  const before = snap();
  refreshPartner().then(() => { if (route.last === 'listen' && $('#sheet').hidden && snap() !== before) renderMoney(); });
}

function expenseSheet(orig) {
  const P = moneyP(); const { groups } = moneyData();
  let paidBy = orig?.paidBy || 'me', split = orig?.split || 'half', group = orig ? (orig.group || '') : (moneyGroup === 'all' ? '' : moneyGroup);
  if (orig?.settle) return settleSheet(orig);
  const chips = (name, opts, cur) => `<div class="chip-row wrap" data-chips="${name}">${opts.map(([v, l]) => `<button type="button" class="chip ${cur === v ? 'on' : ''}" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
  const splitOpts = () => [['half', 'Halb / halb'], ['other', paidBy === 'me' ? `Komplett für ${P}` : 'Komplett für mich'], ['custom', 'Anders aufteilen']];
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg">${orig ? 'Ausgabe' : 'Neue Ausgabe'}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <div class="field"><label for="exDesc">Wofür?</label><input id="exDesc" class="input" maxlength="80" placeholder="z. B. Einkauf, Blumenerde, Tanken" value="${esc(orig?.desc || '')}" autocomplete="off"></div>
    <div class="body-when">
      <div class="field"><label for="exAmt">Betrag (€)</label><input id="exAmt" class="input" inputmode="decimal" placeholder="0,00" value="${orig ? centsInput(orig.amount) : ''}" autocomplete="off"></div>
      <div class="field"><label for="exDate">Datum</label><input id="exDate" class="input" type="date" value="${orig?.date || todayKey()}" max="${todayKey()}"></div>
    </div>
    <p class="eyebrow" style="margin-top:4px">Gruppe</p>${chips('group', groups.map(g => [g.id, g.name]), group)}
    <p class="eyebrow" style="margin-top:14px">Bezahlt von</p>${chips('paid', [['me', 'Mir'], ['other', P]], paidBy)}
    <p class="eyebrow" style="margin-top:14px">Aufteilung</p><div id="exSplit">${chips('split', splitOpts(), split)}</div>
    <div class="field" id="exCustomBox" ${split === 'custom' ? '' : 'hidden'} style="margin-top:10px"><label for="exMine">Mein Anteil (€)</label><input id="exMine" class="input" inputmode="decimal" placeholder="0,00" value="${orig?.split === 'custom' ? centsInput(orig.myPart) : ''}" autocomplete="off"></div>
    <p class="money-preview" id="exPrev"></p>
    <div class="err" id="exErr"></div>
    <button class="btn btn-lime btn-block" id="exSave">Speichern</button>
    ${orig ? '<button class="btn btn-block btn-danger" id="exDel" style="background:transparent;margin-top:8px">Löschen</button>' : ''}`, body => {
    const amount = () => parseCents($('#exAmt', body).value);
    const calc = () => {
      const a = amount(); if (!a) return null;
      let other = split;
      // Aufteilung immer aus meiner Sicht speichern: „komplett für die andere Person“ hängt davon ab, wer bezahlt hat
      if (split === 'other') other = paidBy === 'me' ? 'other' : 'me';
      const mine = split === 'custom' ? parseCents($('#exMine', body).value) : 0;
      if (split === 'custom' && (mine === null || mine > a)) return { err: 'Dein Anteil muss zwischen 0 und dem Betrag liegen.' };
      return { amount: a, myPart: myPartFor(other, a, mine) };
    };
    const preview = () => {
      const c = calc(); const el = $('#exPrev', body);
      if (!c || c.err) { el.textContent = c?.err || ''; return; }
      const net = paidBy === 'me' ? c.amount - c.myPart : -c.myPart;
      el.innerHTML = net > 0 ? `→ ${esc(P)} schuldet dir <b>${fmtEur(net)}</b>` : net < 0 ? `→ Du schuldest ${esc(P)} <b>${fmtEur(-net)}</b>` : '→ Nicht geteilt, nur zur Übersicht';
    };
    const bindChips = () => $$('[data-chips] .chip', body).forEach(b => b.onclick = () => {
      const box = b.closest('[data-chips]'); const name = box.dataset.chips; const v = b.dataset.v;
      $$('.chip', box).forEach(x => x.classList.toggle('on', x === b));
      if (name === 'group') group = v;
      if (name === 'paid') { paidBy = v; $('#exSplit', body).innerHTML = chips('split', splitOpts(), split); bindChips(); }
      if (name === 'split') { split = v; $('#exCustomBox', body).hidden = v !== 'custom'; }
      preview();
    });
    bindChips();
    $('#exAmt', body).oninput = preview; $('#exMine', body).oninput = preview;
    // „Komplett für …“ beim Bearbeiten wiederherstellen
    if (orig && orig.split === 'other') split = 'other';
    preview();
    $('#exSave', body).onclick = () => {
      const desc = $('#exDesc', body).value.trim();
      const c = calc();
      if (!desc) { $('#exErr', body).textContent = 'Wofür war die Ausgabe?'; return; }
      if (!c) { $('#exErr', body).textContent = 'Bitte einen Betrag eintragen, z. B. 12,50.'; return; }
      if (c.err) { $('#exErr', body).textContent = c.err; return; }
      const e = { id: orig?.id || db.uid(), at: orig?.at || new Date().toISOString(), date: $('#exDate', body).value || todayKey(), desc, amount: c.amount, myPart: c.myPart, paidBy, split, ...(group ? { group } : {}), ...(orig?.with || withId() ? { with: orig?.with || withId() } : {}) };
      saveExpenses([...myExpenses().filter(x => x.id !== e.id), e]); closeSheet(); renderMoney();
      toast(orig ? 'Gespeichert' : 'Ausgabe eingetragen');
    };
    $('#exDel', body)?.addEventListener('click', () => { if (!confirm(`„${orig.desc}“ löschen?`)) return; saveExpenses(myExpenses().filter(x => x.id !== orig.id)); closeSheet(); renderMoney(); });
  });
}

function settleSheet(orig) {
  const P = moneyP(); const { groups, bal } = moneyData();
  const scope = orig ? (orig.group || '') : moneyGroup;
  const b = orig ? (orig.paidBy === 'me' ? -orig.amount : orig.amount) : (scope === 'all' ? bal.total : (bal.by[scope] || 0));
  const scopeName = scope === 'all' ? 'alle Gruppen' : groupName(groups, scope);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:8px"><h2 class="h-display h-lg">Ausgleichen</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="muted" style="margin:0 0 14px">${b < 0 ? `Du gibst ${esc(P)} Geld` : `${esc(P)} gibt dir Geld`} · ${esc(scopeName)}</p>
    <div class="body-when">
      <div class="field"><label for="stAmt">Betrag (€)</label><input id="stAmt" class="input" inputmode="decimal" value="${centsInput(Math.abs(b))}" autocomplete="off"></div>
      <div class="field"><label for="stDate">Datum</label><input id="stDate" class="input" type="date" value="${orig?.date || todayKey()}" max="${todayKey()}"></div>
    </div>
    ${scope === 'all' && !orig && Object.values(bal.by).filter(Boolean).length > 1 ? '<p class="tiny-hint">Beim vollen Betrag werden alle Gruppen einzeln auf null gesetzt.</p>' : ''}
    <div class="err" id="stErr"></div>
    <button class="btn btn-lime btn-block section" id="stSave">${orig ? 'Speichern' : 'Als bezahlt eintragen'}</button>
    ${orig ? '<button class="btn btn-block btn-danger" id="stDel" style="background:transparent;margin-top:8px">Löschen</button>' : ''}`, body => {
    $('#stSave', body).onclick = () => {
      const amt = parseCents($('#stAmt', body).value);
      if (!amt) { $('#stErr', body).textContent = 'Bitte einen Betrag eintragen.'; return; }
      const base = { id: orig?.id || db.uid(), at: orig?.at || new Date().toISOString(), date: $('#stDate', body).value || todayKey(), desc: 'Ausgleich', ...(withId() ? { with: withId() } : {}) };
      const entries = orig ? [{ ...orig, ...base, amount: amt, myPart: orig.paidBy === 'me' ? 0 : amt }]
        : settleEntries(bal, scope, amt, base);
      const ids = new Set(entries.map(e => e.id));
      saveExpenses([...myExpenses().filter(x => !ids.has(x.id)), ...entries]); closeSheet(); renderMoney();
      toast('Ausgleich eingetragen');
    };
    $('#stDel', body)?.addEventListener('click', () => { if (!confirm('Diesen Ausgleich löschen?')) return; saveExpenses(myExpenses().filter(x => x.id !== orig.id)); closeSheet(); renderMoney(); });
  });
}

function groupSheet(g) {
  const P = moneyP();
  if (g && !g.own) { toast(`Diese Gruppe hat ${P} angelegt – nur ${P} kann sie ändern`); return; }
  const { list } = moneyData(); const usedBy = g ? list.filter(e => (e.group || '') === g.id).length : 0;
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg">${g ? 'Gruppe bearbeiten' : 'Neue Gruppe'}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <p class="small muted" style="margin:0 0 12px">Für Ausgaben, die ihr gesondert sehen wollt, z. B. Garten, Urlaub oder Auto. Alles fließt trotzdem in die Gesamtbilanz.</p>
    <div class="field"><label for="grName">Name</label><input id="grName" class="input" maxlength="30" placeholder="z. B. Garten" value="${esc(g?.name || '')}" autocomplete="off"></div>
    <div class="err" id="grErr"></div>
    <button class="btn btn-lime btn-block" id="grSave">${g ? 'Speichern' : 'Gruppe anlegen'}</button>
    ${g ? `<button class="btn btn-block btn-danger" id="grDel" style="background:transparent;margin-top:8px" ${usedBy ? 'disabled' : ''}>Gruppe löschen</button>${usedBy ? `<p class="tiny-hint" style="text-align:center">Löschen geht erst, wenn die Gruppe leer ist (${usedBy} ${usedBy === 1 ? 'Eintrag' : 'Einträge'}).</p>` : ''}` : ''}`, body => {
    $('#grSave', body).onclick = () => {
      const name = $('#grName', body).value.trim();
      if (!name) { $('#grErr', body).textContent = 'Gib der Gruppe einen Namen.'; return; }
      if (moneyData().groups.some(x => x.id !== g?.id && x.name.toLowerCase() === name.toLowerCase())) { $('#grErr', body).textContent = 'Eine Gruppe mit diesem Namen gibt es schon.'; return; }
      const id = g?.id || db.uid();
      db.setSetting('expGroups', [...myGroups().filter(x => x.id !== id), { id, name, ...(g?.with || withId() ? { with: g?.with || withId() } : {}) }]);
      moneyGroup = id; closeSheet(); renderMoney();
    };
    $('#grDel', body)?.addEventListener('click', () => {
      if (!confirm(`Gruppe „${g.name}“ löschen?`)) return;
      db.setSetting('expGroups', myGroups().filter(x => x.id !== g.id)); moneyGroup = 'all'; closeSheet(); renderMoney();
    });
  });
}

// ---------- Einstellungen: Unterfenster ----------
const subHead = title => `<div class="sheet-grip"></div>
  <div class="row between" style="margin-bottom:14px;gap:10px"><button class="icon-btn" data-back aria-label="Zurück zu den Einstellungen">${ICON.back}</button><h2 class="h-display h-lg" style="margin:0;flex:1">${title}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>`;
const bindBack = body => $('[data-back]', body)?.addEventListener('click', profileSheet);
const FEATURES = [
  { id: 'fdiary', label: 'Zyklus', hint: 'Periode, fruchtbare Tage und Zyklus-Beschwerden', on: () => !!db.setting('diary') },
  { id: 'fmeals', label: 'Essen', hint: 'Mahlzeiten, Supplements und Beschwerden nach dem Essen', on: () => mealsEnabled() },
  { id: 'frecipes', label: 'Rezepte', hint: 'Eure Rezeptsammlung – gemeinsam mit der verbundenen Person', on: () => recipesEnabled() },
  { id: 'flists', label: 'Listen', hint: 'Wünsche, Dates & Bucket-List, Filme & Serien, gemeinsame Ausgaben', on: () => listsEnabled() },
  { id: 'fkcal', label: 'Kalorien', hint: 'Verbrauch beim Training, Schätzung aus Mahlzeiten und Tagesbilanz (Mahlzeiten im Reiter Essen)', on: () => kcalEnabled() },
];
const featureSummary = () => { const on = FEATURES.filter(f => f.on()).map(f => f.label); return on.length ? `An: ${on.join(', ')}` : 'Zyklus, Essen, Rezepte, Listen und Kalorien einblenden'; };

function featuresSheet() {
  openSheet(`${subHead('Funktionen')}
    <p class="small muted" style="margin:0 0 14px">Zyklus, Essen, Rezepte und Listen bekommen je einen eigenen Reiter unten, Kalorien erscheinen bei Training, Essen und Körperdaten. Beim Ausblenden bleiben deine Daten erhalten.</p>
    <div class="stack">${FEATURES.map(f => `<button class="toggle-row" id="${f.id}" aria-pressed="${f.on()}"><span><b>${f.label}</b><span class="small muted" style="display:block">${f.hint}</span></span><span class="switch ${f.on() ? 'on' : ''}"></span></button>`).join('')}</div>`, body => {
    bindBack(body);
    const done = (on, label) => { toast(on ? `${label} aktiviert – neuer Reiter unten` : `${label} ausgeblendet (Daten bleiben erhalten)`); route.after = featuresSheet; route(); };
    $('#fdiary', body).onclick = () => { const meals = mealsEnabled(); const on = !db.setting('diary'); db.setSetting('diary', on); db.setSetting('meals', meals); done(on, 'Zyklus'); };
    $('#fmeals', body).onclick = () => { const on = !mealsEnabled(); db.setSetting('meals', on); done(on, 'Essen'); };
    $('#frecipes', body).onclick = () => { const on = !recipesEnabled(); db.setSetting('recipes', on); done(on, 'Rezepte'); };
    $('#flists', body).onclick = () => { const on = !listsEnabled(); db.setSetting('listsOn', on); done(on, 'Listen'); };
    $('#fkcal', body).onclick = () => { const on = !kcalEnabled(); db.setSetting('kcal', on); toast(on ? 'Kalorien aktiviert – unter Körperdaten kannst du Größe und Alter eintragen' : 'Kalorien ausgeblendet (Daten bleiben erhalten)'); route.after = featuresSheet; route(); };
  });
}

function lookSheet() {
  openSheet(`${subHead('Aussehen & Anordnung')}
    <p class="eyebrow">Akzentfarbe</p>
    <p class="small muted" style="margin:0 0 10px">Farbe für Knöpfe, Timer und Markierungen</p>
    <div class="accent-pick" role="radiogroup" aria-label="Akzentfarbe">${ACCENTS.map(a => `<button role="radio" aria-checked="${accentOf().k === a.k}" aria-label="${a.label}" data-acc="${a.k}" style="background:${a.c}" class="${accentOf().k === a.k ? 'on' : ''}"></button>`).join('')}</div>
    <div class="stack section">
      <button class="toggle-row" id="homeOrderBtn"><span><b>Home anpassen</b><span class="small muted" style="display:block">Bereiche auf dem Startbildschirm sortieren und ausblenden</span></span><span class="muted">›</span></button>
      <button class="toggle-row" id="tabOrderBtn"><span><b>Reiter anordnen</b><span class="small muted" style="display:block">Reihenfolge der Reiter in der Navigation unten</span></span><span class="muted">›</span></button>
    </div>`, body => {
    bindBack(body);
    $$('[data-acc]', body).forEach(b => b.onclick = () => {
      db.setSetting('accent', b.dataset.acc); applyAccent();
      $$('[data-acc]', body).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    });
    $('#homeOrderBtn', body).onclick = homeOrderSheet;
    $('#tabOrderBtn', body).onclick = tabOrderSheet;
  });
}

// ---------- Reihenfolge der Reiter (pro Profil, wird mit dem Konto abgeglichen) ----------
const DEFAULT_TABS = ['home', 'plan', 'tagebuch', 'essen', 'rezepte', 'listen'];
function tabOrder() {
  const saved = (db.setting('tabOrder') || []).filter(t => DEFAULT_TABS.includes(t));
  return [...saved, ...DEFAULT_TABS.filter(t => !saved.includes(t))];
}
function applyTabOrder() {
  const bar = $('#tabbar');
  tabOrder().forEach(t => { const a = $(`a[data-tab="${t}"]`, bar); if (a) bar.appendChild(a); });
}

function tabOrderSheet() {
  const draw = () => {
    const order = tabOrder();
    const row = (t, i) => {
      const a = $(`#tabbar a[data-tab="${t}"]`);
      const off = a.hidden;
      return `<div class="order-row ${off ? 'off' : ''}">
        <span class="order-ic">${$('svg', a).outerHTML}</span>
        <span><b>${esc($('span', a).textContent)}</b>${off ? '<span class="small muted" style="display:block">ausgeblendet</span>' : ''}</span>
        <button class="icon-btn" data-mv="-1" data-i="${i}" aria-label="${esc($('span', a).textContent)} nach links" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button class="icon-btn" data-mv="1" data-i="${i}" aria-label="${esc($('span', a).textContent)} nach rechts" ${i === order.length - 1 ? 'disabled' : ''}>↓</button>
      </div>`;
    };
    openSheet(`<div class="sheet-grip"></div>
      <div class="row between" style="margin-bottom:6px"><h2 class="h-display h-lg">Reiter anordnen</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
      <p class="small muted" style="margin:0 0 14px">Oben = ganz links in der Navigation unten. Änderungen gelten sofort.</p>
      <div class="stack">${order.map(row).join('')}</div>
      <div class="row section" style="gap:10px"><button class="btn btn-ghost" id="toReset" style="flex:1">Standard</button><button class="btn btn-lime" data-close style="flex:1">Fertig</button></div>`, body => {
      $$('[data-mv]', body).forEach(b => b.onclick = () => {
        const o = tabOrder(); const i = Number(b.dataset.i); const j = i + Number(b.dataset.mv);
        if (j < 0 || j >= o.length) return;
        [o[i], o[j]] = [o[j], o[i]];
        db.setSetting('tabOrder', o); applyTabOrder(); draw();
      });
      $('#toReset', body).onclick = () => { db.setSetting('tabOrder', null); applyTabOrder(); draw(); };
    });
  };
  draw();
}

// ---------- Home anordnen ----------
const HOME_BLOCKS = [
  { k: 'hero', label: 'Heutiges Training', hint: 'Plan, Start-Knopf, Ruhetag – ein laufendes Training erscheint immer' },
  { k: 'quick', label: 'Schnellstart', hint: 'Freies Training, andere Einheit, draußen' },
  { k: 'trainplan', label: 'Trainingsplan', hint: 'was heute und morgen ansteht – Coach, eigene Pläne, draußen' },
  { k: 'myplans', label: 'Meine Pläne', hint: 'deine Pläne zum spontanen Starten', feature: () => myPlans().length > 0, off: 'erscheint, sobald du einen eigenen Plan erstellt hast' },
  { k: 'cycle', label: 'Zyklus', feature: () => !!db.setting('diary') },
  { k: 'meals', label: 'Essen', hint: 'Mahlzeiten-Tagebuch und Beschwerden', feature: () => mealsEnabled() },
  { k: 'foodplan', label: 'Essensplan', hint: 'was heute und morgen auf den Tisch kommt', feature: () => recipesEnabled(), off: 'erscheint, wenn Rezepte eingeschaltet sind' },
  { k: 'partner', label: 'Verbindungen', hint: 'Training und Zyklus der Personen, die das mit dir teilen', feature: () => isPaired(), off: 'erscheint, sobald du mit jemandem verbunden bist' },
  { k: 'recovery', label: 'Erholung', hint: 'Körper mit Muskeln' },
  { k: 'week', label: 'Diese Woche', hint: 'Wochentage mit Plan' },
  { k: 'stats', label: 'Wochenzahlen', hint: 'Einheiten, bewegtes Gewicht, gesamt' },
  { k: 'recent', label: 'Zuletzt', hint: 'die letzten drei Trainings' },
];
const DEFAULT_HOME = HOME_BLOCKS.map(b => b.k);
function homeOrder() {
  const saved = (db.setting('homeOrder') || []).filter(k => DEFAULT_HOME.includes(k));
  // neue Bereiche (aus späteren Versionen) an ihrer Standardstelle einfügen
  DEFAULT_HOME.forEach((k, i) => { if (!saved.includes(k)) saved.splice(Math.min(i, saved.length), 0, k); });
  return saved;
}
const homeHidden = () => (db.setting('homeHidden') || []).filter(k => !HOME_BLOCKS.find(b => b.k === k)?.fixed);

function homeOrderSheet() {
  const draw = () => {
    const order = homeOrder(), hidden = homeHidden();
    const row = (k, i) => {
      const b = HOME_BLOCKS.find(x => x.k === k);
      const on = !hidden.includes(k), avail = !b.feature || b.feature();
      const sub = !avail ? (b.off || 'in den Zusatzfunktionen ausgeschaltet') : !on ? 'ausgeblendet' : b.hint || '';
      return `<div class="order-row home-row ${on && avail ? '' : 'off'}">
        <span><b>${b.label}</b>${sub ? `<span class="small muted" style="display:block">${sub}</span>` : ''}</span>
        ${b.fixed ? '<span class="small muted" style="width:44px;text-align:center">immer</span>' : `<button class="switch-btn" data-hide="${k}" aria-pressed="${on}" aria-label="${b.label} ${on ? 'ausblenden' : 'einblenden'}"><span class="switch ${on ? 'on' : ''}"></span></button>`}
        <button class="icon-btn" data-mv="-1" data-i="${i}" aria-label="${b.label} nach oben" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button class="icon-btn" data-mv="1" data-i="${i}" aria-label="${b.label} nach unten" ${i === order.length - 1 ? 'disabled' : ''}>↓</button>
      </div>`;
    };
    openSheet(`<div class="sheet-grip"></div>
      <div class="row between" style="margin-bottom:6px"><h2 class="h-display h-lg">Home anpassen</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
      <p class="small muted" style="margin:0 0 14px">Reihenfolge mit ↑ ↓ ändern, Bereiche mit dem Schalter ein- oder ausblenden. Gilt sofort und auf allen deinen Geräten.</p>
      <div class="stack">${order.map(row).join('')}</div>
      <div class="row section" style="gap:10px"><button class="btn btn-ghost" id="hoReset" style="flex:1">Standard</button><button class="btn btn-lime" data-close style="flex:1">Fertig</button></div>`, body => {
      const apply = () => { if (route.last === 'home') renderHome(); draw(); };
      $$('[data-mv]', body).forEach(b => b.onclick = () => {
        const o = homeOrder(); const i = Number(b.dataset.i), j = i + Number(b.dataset.mv);
        if (j < 0 || j >= o.length) return;
        [o[i], o[j]] = [o[j], o[i]]; db.setSetting('homeOrder', o); apply();
      });
      $$('[data-hide]', body).forEach(b => b.onclick = () => {
        const h = homeHidden(), k = b.dataset.hide;
        db.setSetting('homeHidden', h.includes(k) ? h.filter(x => x !== k) : [...h, k]); apply();
      });
      $('#hoReset', body).onclick = () => { db.setSetting('homeOrder', null); db.setSetting('homeHidden', null); apply(); };
    });
  };
  draw();
}

// ---------- Hilfen für Zahlen ----------
const fmt1 = v => v == null ? '–' : Number(v).toLocaleString('de-DE', { maximumFractionDigits: 1 });
const pctTxt = v => { const n = Math.round(v * 100); return n === 0 ? '±0 %' : `${Math.abs(n)} %`; };

// ---------- Training nach Zyklusphase ----------
const TRAIN_HINT = {
  'Menstruation': 'Hör auf deinen Körper: Bei Krämpfen oder starker Blutung ist leichteres Training völlig okay – Bewegung lindert bei vielen sogar die Beschwerden.',
  'Follikelphase': 'Die Energie steigt bei vielen jetzt an – gute Phase, um Gewichte zu steigern.',
  'Fruchtbare Tage': 'Viele fühlen sich rund um den Eisprung besonders stark – eine gute Gelegenheit für Bestwerte. Auf saubere Technik achten.',
  'Lutealphase': 'Kraft und Ausdauer können etwas nachlassen, der Körper ist wärmer. Gewicht halten statt steigern ist völlig in Ordnung – mehr trinken.',
};

function dayForm() {
  const k = todayKey(); const diary = db.diary(); const e = normDay(diary[k]);
  const f = { reasons: [], light: false, phase: null };
  if (db.setting('diary')) {
    const info = cycleInfo(diary);
    const st = info.hasData ? dayStatus(info, diary, k) : {};
    if (st.phase) {
      f.phase = st.phase; f.cycleDay = st.cycleDay;
      const tp = trainingByPhase(db.sessions().filter(x => x.finished), diary, info);
      const p = tp.phases[st.phase];
      if (tp.n >= 6 && p?.n >= 2) f.own = p.avg;
      if (st.phase === 'Menstruation' && (e.period === 'stark' || e.cycleTags.some(t => ['Krämpfe', 'Unterleibsschmerzen'].includes(t)))) { f.light = true; f.reasons.push(e.period === 'stark' ? 'starke Periode' : 'Unterleibsbeschwerden'); }
    }
  }
  return f;
}

function formBanner(s) {
  const f = dayForm();
  if (!f.phase && !f.reasons.length) return '';
  const canLighten = s.entries.some(e => ex(e.exId)?.type !== 'cardio' && e.sets.some(x => !x.done && !x.warm && Number(x.w) > 0));
  return `<div class="form-banner ${f.light ? 'warn' : ''}">
    ${f.phase ? `<p class="eyebrow" style="margin:0 0 4px">Zyklustag ${f.cycleDay} · ${f.phase}</p><p class="small" style="margin:0">${TRAIN_HINT[f.phase]}${f.own != null ? ` <b>Deine Daten: in dieser Phase im Schnitt ${pctTxt(f.own)} Kraft.</b>` : ''}</p>` : ''}
    ${f.reasons.length ? `<p class="small" style="margin:${f.phase ? '8px' : '0'} 0 0"><b>Heute ${f.reasons.join(' und ')}</b> – Gewicht halten oder etwas leichter trainieren ist völlig okay.</p>` : ''}
    ${f.light && canLighten && !s.lighter ? `<button class="btn btn-sm" id="lighter" style="margin-top:10px">Heute 10 % leichter</button>` : ''}
    ${s.lighter ? '<p class="small muted" style="margin:8px 0 0">Heute leichter – bremst deine Steigerung nicht.</p>' : ''}  </div>`;
}

function lightenEntry(entry) {
  const e = ex(entry.exId); if (!e || e.type === 'cardio' || entry.light) return;
  const step = e.step || 2.5;
  entry.light = true;
  entry.sets.forEach(x => { if (!x.done && !x.warm && Number(x.w) > 0) x.w = Math.max(0, Math.round(Number(x.w) * 0.9 / step) * step); });
}

// ---------- Übungs-Menü im Training ----------
function exMenuSheet(s, ei) {
  const entry = s.entries[ei]; const e = ex(entry.exId);
  const alts = e.type === 'cardio' ? allExercises().filter(x => x.type === 'cardio' && x.id !== e.id && !s.entries.some(en => en.exId === x.id)).slice(0, 6) : altsFor(e, s, 6);
  const hasDone = entry.sets.some(x => x.done);
  openSheet(`<div class="sheet-grip"></div>
    <div class="row" style="gap:12px;margin-bottom:14px"><span class="menu-thumb">${img(e)}</span><h2 class="h-display h-lg" style="margin:0">${esc(e.name)}</h2></div>
    <p class="eyebrow">Gerät belegt? Tauschen gegen</p>
    <div class="card" style="padding:4px 12px">${alts.length ? alts.map(a => { const l = db.historyFor(a.id)[0]; return `<button class="alt-row" data-alt="${a.id}">${img(a)}<span>${esc(a.name)}</span><span class="small muted">${l ? (a.type === 'cardio' ? fmtDate(l.date) : `${fmtKg(Math.max(...l.sets.map(x => x.w || 0)))} kg`) : 'neu'}</span></button>`; }).join('') : '<p class="small muted">Keine passende Alternative im Katalog.</p>'}</div>
    ${hasDone ? '<p class="tiny-hint">Bereits erledigte Sätze bleiben gespeichert, die neue Übung kommt direkt dahinter.</p>' : ''}
    <div class="row section" style="gap:10px">
      <button class="btn btn-ghost" id="mvUp" style="flex:1" ${ei === 0 ? 'disabled' : ''}>↑ Nach oben</button>
      <button class="btn btn-ghost" id="mvDown" style="flex:1" ${ei === s.entries.length - 1 ? 'disabled' : ''}>↓ Nach unten</button>
    </div>
    ${e.type !== 'cardio' ? `<button class="toggle-row section" id="mbw" aria-pressed="${!!e.bwOnly}"><span><b>Nur mit Eigengewicht</b><span class="small muted" style="display:block">ohne Gewichtsfeld, Steigerung über Wiederholungen</span></span><span class="switch ${e.bwOnly ? 'on' : ''}"></span></button>
    <button class="toggle-row" id="mrest"><span><b>Pausenzeit</b><span class="small muted" style="display:block">${fmtSec(restFor(e, goalOf().goal, goalOf().level))} min${restCfg().ex?.[e.id] ? ' – nur für diese Übung' : restCfg().all ? ' – für alle Übungen' : ' – automatisch'}</span></span><span class="muted">›</span></button>` : ''}
    <button class="btn btn-block btn-danger section" id="exDel" style="background:transparent">Übung entfernen</button>`, body => {
    const done = msg => { db.saveSession(s); closeSheet(); if (msg) toast(msg); renderTraining(); };
    $('#mbw', body)?.addEventListener('click', () => {
      const on = !isBwOnly(e.id); setBwOnly(e.id, on);
      if (on) entry.sets.forEach(x => { if (!x.done) x.w = 0; });
      done(on ? 'Nur Eigengewicht – ohne Gewichtsfeld' : 'Mit Gewicht');
    });
    $('#mrest', body)?.addEventListener('click', () => restSheet(e.id, s));
    $$('[data-alt]', body).forEach(b => b.onclick = () => {
      const en = newEntry(b.dataset.alt); if (s.lighter) lightenEntry(en);
      if (hasDone) { entry.sets = entry.sets.filter(x => x.done); s.entries.splice(ei + 1, 0, en); }
      else s.entries[ei] = en;
      done(`Getauscht: ${ex(b.dataset.alt).name}`);
    });
    $('#mvUp', body).onclick = () => { if (ei > 0) { [s.entries[ei - 1], s.entries[ei]] = [s.entries[ei], s.entries[ei - 1]]; done(); } };
    $('#mvDown', body).onclick = () => { if (ei < s.entries.length - 1) { [s.entries[ei + 1], s.entries[ei]] = [s.entries[ei], s.entries[ei + 1]]; done(); } };
    $('#exDel', body).onclick = () => {
      if (hasDone && !confirm(`${e.name} entfernen? Die bereits erledigten Sätze werden gelöscht.`)) return;
      s.entries.splice(ei, 1); done(`${e.name} entfernt`);
    };
  });
}

// ---------- Stillstand ----------
function altsFor(e, s, n = 4) {
  const prim = Object.entries(musclesOf(e)).filter(([, w]) => w >= 1).map(([m]) => m);
  return allExercises()
    .filter(x => x.id !== e.id && x.type !== 'cardio' && !s.entries.some(en => en.exId === x.id))
    .map(x => { const ms = musclesOf(x); return { x, sc: prim.reduce((a, m) => a + (ms[m] || 0), 0) }; })
    .filter(o => o.sc >= 1).sort((a, b) => b.sc - a.sc).slice(0, n).map(o => o.x);
}

function plateauSheet(s, ei) {
  const entry = s.entries[ei]; const e = ex(entry.exId);
  const hist = db.historyFor(entry.exId, s.id); const pl = plateau(e, hist);
  if (!pl) return;
  const { goal, level } = goalOf(); const t = exerciseTargets(e, goal, level);
  const alts = altsFor(e, s);
  const range = t.repMax <= 10 ? '10–15 Wdh. mit etwas weniger Gewicht' : '6–8 Wdh. mit mehr Gewicht';
  openSheet(`<div class="sheet-grip"></div>
    <span class="tag">Stillstand</span>
    <h2 class="h-display h-lg" style="margin:10px 0 6px">${esc(e.name)}</h2>
    <p class="small muted" style="margin:0 0 14px">Seit ${pl.sessions} Einheiten (${pl.days} Tage) kein neuer Bestwert. Das ist normal – der Körper braucht dann einen neuen Reiz. Wähl eine Möglichkeit:</p>
    <div class="stack">
      <div class="card opt"><b>1 · Leichte Einheit</b><p class="small muted">Heute ca. 10 % weniger Gewicht, saubere Technik, nicht bis ans Limit. Danach geht es normal weiter – oft mit neuem Schwung.</p>${entry.light ? '<p class="small lime" style="margin:0">Heute schon leichter ✓</p>' : '<button class="btn btn-sm" id="plLight">Heute leichter</button>'}</div>
      <div class="card opt"><b>2 · Variante für 3–4 Wochen</b><p class="small muted">Gleiche Muskeln, anderer Reiz. Tippen tauscht die Übung in diesem Training.</p>
        ${alts.length ? alts.map(a => { const l = db.historyFor(a.id)[0]; return `<button class="alt-row" data-alt="${a.id}">${img(a)}<span>${esc(a.name)}</span><span class="small muted">${l ? `${fmtKg(Math.max(...l.sets.map(x => x.w || 0)))} kg` : 'neu'}</span></button>`; }).join('') : '<p class="small muted" style="margin:0">Keine passende Alternative im Katalog.</p>'}</div>
      <div class="card opt"><b>3 · Anderer Wiederholungsbereich</b><p class="small muted" style="margin-bottom:0">Für 3–4 Wochen ${range} statt ${t.repMin}–${t.repMax} Wdh. Danach zurück zum gewohnten Bereich.</p></div>
      <div class="card opt"><b>4 · Erholung prüfen</b><p class="small muted" style="margin-bottom:0">Genug Schlaf (7+ h), ausreichend Eiweiß und Kalorien sind oft der Schlüssel.</p></div>
    </div>
    <button class="btn btn-ghost btn-block section" id="plHide">Ausblenden bis zum nächsten Training</button>`, body => {
    $('#plLight', body)?.addEventListener('click', () => { lightenEntry(entry); db.saveSession(s); closeSheet(); toast('Gewicht um ca. 10 % reduziert'); renderTraining(); });
    $$('[data-alt]', body).forEach(b => b.onclick = () => { const en = newEntry(b.dataset.alt); if (s.lighter) lightenEntry(en); s.entries[ei] = en; db.saveSession(s); closeSheet(); toast(`Getauscht: ${ex(b.dataset.alt).name}`); renderTraining(); });
    $('#plHide', body).onclick = () => { prefs.plateauSeen = { ...(prefs.plateauSeen || {}), [entry.exId]: hist[0]?.date }; savePrefs(); closeSheet(); renderTraining(); };
  });
}

// ---------- Auswertungs-Karten ----------
const PHASE_SHORT = { 'Menstruation': 'Periode', 'Follikelphase': 'Follikel', 'Fruchtbare Tage': 'Fruchtbar', 'Lutealphase': 'Luteal' };

function trainingPhaseCard(diary, info) {
  if (!info.hasData) return '';
  const tp = trainingByPhase(db.sessions().filter(s => s.finished), diary, info);
  const rows = PHASES.map(p => ({ p, ...tp.phases[p] }));
  const max = Math.max(0.03, ...rows.filter(r => r.avg != null).map(r => Math.abs(r.avg)));
  return `<div class="card section"><p class="eyebrow">Training & Zyklus</p>
    ${tp.n >= 6 ? rows.map(r => `<div class="dev-row"><span>${PHASE_SHORT[r.p]}</span><div class="dev"><i class="${(r.avg || 0) >= 0 ? 'pos' : 'neg'}" style="width:${r.avg == null ? 0 : Math.abs(r.avg) / max * 50}%"></i></div><b>${r.n >= 2 ? pctTxt(r.avg) : '–'}</b></div>`).join('')
      + '<p class="tiny-hint">Kraft im Vergleich zu deinem Schnitt der umliegenden Wochen. „–“ = noch zu wenige Trainings in dieser Phase.</p>'
      : `<p class="small muted" style="margin:0">Ab etwa 6 Trainings mit eingetragenem Zyklus zeigt die App, in welcher Phase du stärker oder schwächer bist (bisher ${tp.n}).</p>`}
  </div>`;
}

// Statistik: Training draußen der letzten 30 Tage je Aktivität
function outdoorStatsCard(sessions) {
  const out = sessions.filter(s => s.outdoor);
  if (!out.length) return '';
  const since = Date.now() - 30 * 86400000;
  const rows = OUTDOOR.map(a => {
    const all = out.filter(s => s.entries[0]?.exId === a.id).map(s => ({ t: new Date(s.date).getTime(), ...s.entries[0].sets[0] }));
    const recent = all.filter(x => x.t >= since);
    if (!recent.length) return null;
    const min = recent.reduce((s, x) => s + (x.min || 0), 0);
    const withKm = recent.filter(x => x.km > 0), km = withKm.reduce((s, x) => s + x.km, 0);
    const kmMin = withKm.reduce((s, x) => s + x.min, 0);
    const longest = Math.max(0, ...all.map(x => x.km || 0));
    return `<div class="out-stat">${img(a)}<div><b>${a.name}</b> <span class="muted small">${recent.length}×</span>
      <span class="small muted" style="display:block">${[`${min} min`, km ? `${distText(a, km)} gesamt` : '', km ? `Ø ${paceText(a, kmMin, km)}` : ''].filter(Boolean).join(' · ')}</span>
      ${longest ? `<span class="small muted" style="display:block">Weiteste Strecke: ${distText(a, longest)}</span>` : ''}</div></div>`;
  }).filter(Boolean);
  if (!rows.length) return '';
  // Laufkilometer je Woche (letzte 8 Wochen)
  const ws0 = weekStartOf(todayKey());
  const wk = Array.from({ length: 8 }, (_, i) => { const a = addDays(ws0, (i - 7) * 7), b = addDays(a, 6); return { a, km: out.filter(s => s.entries[0]?.exId === 'laufen' && keyOf(new Date(s.date)) >= a && keyOf(new Date(s.date)) <= b).reduce((x, s) => x + (s.entries[0].sets[0].km || 0), 0) }; });
  const mx = Math.max(...wk.map(w => w.km));
  const bars = mx ? `<p class="eyebrow" style="margin-top:14px">Laufen · km pro Woche</p><div class="km-weeks">${wk.map((w, i) => `<div><span class="small">${w.km ? fmtDec(w.km, 0) : ''}</span><i style="height:${w.km / mx * 100}%" class="${i === 7 ? 'now' : ''}"></i><span class="small muted">${parseKey(w.a).getDate()}.${parseKey(w.a).getMonth() + 1}.</span></div>`).join('')}</div>` : '';
  return `<div class="card section"><p class="eyebrow">Ausdauer · letzte 30 Tage</p>${rows.join('')}${bars}</div>`;
}

// ---------- Körperdaten ----------
const BODY_FIELDS = [
  { k: 'weight', l: 'Körpergewicht', u: 'kg', step: 0.1 },
  { k: 'fat', l: 'Körperfett', u: '%', step: 0.1 },
  { k: 'waist', l: 'Bauchumfang', u: 'cm', step: 0.5 },
  { k: 'chest', l: 'Brustumfang', u: 'cm', step: 0.5 },
  { k: 'arm', l: 'Oberarm', u: 'cm', step: 0.5 },
  { k: 'hip', l: 'Hüfte', u: 'cm', step: 0.5 },
];
const fmtNum = v => Number(v).toLocaleString('de-DE', { maximumFractionDigits: 1 });
let bodyMetric = 'weight', bodyPart = 'alle';
// Tageszeit einer Messung (nur bei Messungen mit Uhrzeit; ältere Einträge haben keine)
const DAYPARTS = [['morgens', 'Morgens'], ['mittags', 'Mittags'], ['abends', 'Abends']];
const daypart = x => { if (!x.timed) return null; const h = new Date(x.date).getHours(); return h < 11 ? 'morgens' : h < 17 ? 'mittags' : 'abends'; };
const fmtTime = d => new Date(d).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
function renderBody(seg) {
  const all = db.bodyLog();
  const parts = new Set(all.map(daypart).filter(Boolean));
  if (parts.size < 2 && !parts.has(bodyPart)) bodyPart = 'alle';
  const log = bodyPart === 'alle' ? all : all.filter(x => daypart(x) === bodyPart);
  const goal = db.plan()?.goal;
  const lead = goal === 'muskelaufbau' || goal === 'kraft'
    ? 'Beim Muskelaufbau sind 0,25–0,5 % Körpergewicht Zunahme pro Woche ein guter Richtwert.'
    : goal === 'fettabbau' || goal === 'definition'
      ? 'Beim Fettabbau sind 0,5–1 % Körpergewicht pro Woche nachhaltig. Der Bauchumfang zeigt oft mehr als die Waage.'
      : 'Miss am besten einmal pro Woche, morgens nüchtern und unter gleichen Bedingungen.';
  const withVal = k => log.filter(x => x[k] !== undefined && x[k] !== '');
  const latest = k => withVal(k).slice(-1)[0];
  const first = k => withVal(k)[0];
  const used = BODY_FIELDS.filter(f => withVal(f.k).length);
  if (used.length && !used.some(f => f.k === bodyMetric)) bodyMetric = used[0].k;
  const m = BODY_FIELDS.find(f => f.k === bodyMetric);
  const pts = withVal(bodyMetric).map(x => ({ x: x.date, y: Number(x[bodyMetric]) }));
  const d = pts.length > 1 ? pts[pts.length - 1].y - pts[0].y : 0;

  view.innerHTML = `
    ${progTop('Körperdaten')}
    ${seg}
    ${parts.size > 1 || bodyPart !== 'alle' ? `<div class="chip-row" id="bpart">${[['alle', 'Alle Zeiten'], ...DAYPARTS].map(([k, l]) => `<button class="chip ${bodyPart === k ? 'on' : ''}" data-bp="${k}">${l}</button>`).join('')}</div>` : ''}
    ${!log.length && all.length ? `<p class="small muted">Noch keine Messungen ${DAYPARTS.find(p => p[0] === bodyPart)?.[1].toLowerCase()}.</p>` : ''}
    ${log.length ? `
    <div class="card">
      <div class="row between"><div><p class="eyebrow">${m.l}</p><div class="num" style="font-size:44px;line-height:1">${fmtNum(pts[pts.length - 1].y)}<span class="muted" style="font-size:20px"> ${m.u}</span></div></div>
      ${pts.length > 1 ? `<span class="tag ${d ? '' : 'tag-dark'}">${d > 0 ? '+' : d < 0 ? '−' : '±'}${fmtNum(Math.abs(d))} ${m.u} seit ${fmtDate(pts[0].x)}</span>` : ''}</div>
      ${pts.length > 1 ? lineChart(pts) : '<p class="small muted">Ab der zweiten Messung erscheint hier die Kurve.</p>'}
    </div>
    <div class="body-grid section">${used.map(f => {
      const l = latest(f.k), fi = first(f.k); const dd = Number(l[f.k]) - Number(fi[f.k]);
      return `<button class="stat body-stat ${f.k === bodyMetric ? 'on' : ''}" data-m="${f.k}"><div class="v">${fmtNum(l[f.k])}<span class="muted" style="font-size:14px"> ${f.u}</span></div><div class="l">${f.l}${dd ? ` · ${dd > 0 ? '+' : '−'}${fmtNum(Math.abs(dd))}` : ''}</div></button>`;
    }).join('')}</div>` : all.length ? '' : `
    <div class="hero hero-rest"><span class="tag">Körperdaten</span><h2 class="h-display h-xl" style="margin:14px 0 8px">Mehr als<br>die Waage.</h2><p class="muted" style="margin:0">Trag Gewicht und Umfänge ein und sieh, wie sich dein Körper verändert.</p></div>`}
    ${!kcalEnabled() ? '' : (() => { const kp = kcalProfile(); const sx = { w: 'weiblich', m: 'männlich', x: 'keine Angabe' }[kp.sex]; return `<button class="card row between section kprof-card" id="kprofEdit" style="text-align:left;width:100%"><div><p class="eyebrow" style="margin:0 0 2px">Für Kalorien</p><span class="small ${profileReady() ? '' : 'muted'}">${profileReady() ? `${sx} · ${kp.height} cm · ${new Date().getFullYear() - kp.birthYear} Jahre · ${(PAL[kp.pal] || PAL.sitzend).label} · Ziel ${KCAL_GOALS[kcalGoal()].label}` : 'Geschlecht, Größe und Alter eintragen – für Grundumsatz und verbrannte Kalorien'}</span></div>${ICON.edit}</button>`; })()}
    <p class="small muted section" style="margin-bottom:10px">${lead}</p>
    <button class="btn btn-lime btn-block" id="addbody">${ICON.plus} Messung eintragen</button>
    ${log.length ? `<div class="section"><p class="eyebrow">${bodyPart === 'alle' ? 'Alle Messungen' : `Messungen ${DAYPARTS.find(p => p[0] === bodyPart)[1].toLowerCase()}`}</p><div class="card">${log.slice().reverse().map(x => `<div class="pr-row" style="grid-template-columns:74px 1fr auto"><span class="muted small">${fmtDate(x.date)}${x.timed ? `<br>${fmtTime(x.date)} Uhr` : ''}</span><span class="small">${BODY_FIELDS.filter(f => x[f.k] !== undefined && x[f.k] !== '').map(f => `${fmtNum(x[f.k])} ${f.u}`).join(' · ')}</span><button class="icon-btn" data-del="${x.id}" aria-label="Messung löschen" style="width:32px;height:32px;background:transparent">${ICON.trash}</button></div>`).join('')}</div></div>` : ''}`;
  bindTop();
  $$('[data-m]').forEach(b => b.onclick = () => { bodyMetric = b.dataset.m; renderFortschritt(); });
  $$('[data-bp]').forEach(b => b.onclick = () => { bodyPart = b.dataset.bp; renderFortschritt(); });
  $$('[data-del]').forEach(b => b.onclick = () => { if (confirm('Diese Messung löschen?')) { db.deleteBody(b.dataset.del); renderFortschritt(); } });
  $('#addbody').onclick = bodySheet;
  $('#kprofEdit')?.addEventListener('click', () => kcalProfileSheet(renderFortschritt));
}
function bodySheet() {
  const last = db.bodyLog().slice(-1)[0] || {};
  const now = new Date();
  const today = todayKey();
  const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg">Messung</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <div class="body-when">
      <div class="field"><label for="bdate">Datum</label><input id="bdate" class="input" type="date" value="${today}" max="${today}"></div>
      <div class="field"><label for="btime">Uhrzeit</label><input id="btime" class="input" type="time" value="${nowTime}"></div>
    </div>
    <div class="chip-row wrap" style="margin:-4px 0 14px">${[['07:00', 'Morgens'], ['13:00', 'Mittags'], ['19:00', 'Abends']].map(([t, l]) => `<button type="button" class="chip" data-bt="${t}">${l}</button>`).join('')}</div>
    <div class="body-form">${BODY_FIELDS.map(f => `<div class="field"><label for="b_${f.k}">${f.l} (${f.u})</label><input id="b_${f.k}" class="input" inputmode="decimal" placeholder="${last[f.k] !== undefined && last[f.k] !== '' ? fmtNum(last[f.k]) : '–'}" autocomplete="off"></div>`).join('')}</div>
    <p class="tiny-hint">Alle Felder sind freiwillig. Grau steht dein letzter Wert.</p>
    <div class="err" id="berr"></div>
    <button class="btn btn-lime btn-block" id="bsave">Speichern</button>`, body => {
    $$('[data-bt]', body).forEach(b => b.onclick = () => { $('#btime', body).value = b.dataset.bt; $$('[data-bt]', body).forEach(x => x.classList.toggle('on', x === b)); });
    $('#btime', body).oninput = () => $$('[data-bt]', body).forEach(x => x.classList.remove('on'));
    $('#bsave', body).onclick = () => {
      const t = /^\d{2}:\d{2}$/.test($('#btime', body).value) ? $('#btime', body).value : nowTime;
      const entry = { date: new Date(`${$('#bdate', body).value || today}T${t}:00`).toISOString(), timed: true };
      let any = false, bad = false;
      BODY_FIELDS.forEach(f => {
        const raw = $(`#b_${f.k}`, body).value.trim().replace(',', '.');
        if (!raw) return;
        const v = Number(raw);
        if (!isFinite(v) || v <= 0) { bad = true; return; }
        entry[f.k] = Math.round(v * 10) / 10; any = true;
      });
      if (bad) { $('#berr', body).textContent = 'Bitte nur Zahlen eintragen, z. B. 82,5.'; return; }
      if (!any) { $('#berr', body).textContent = 'Trag mindestens einen Wert ein.'; return; }
      db.addBody(entry); closeSheet(); toast('Messung gespeichert'); renderFortschritt();
    };
  });
}

function kw(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  return Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 86400000 + 1) / 7);
}

function lineChart(pts) {
  const W = 320, H = 170, pl = 30, pr = 10, pt = 12, pb = 22;
  const ys = pts.map(p => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (hi === lo) { hi += 5; lo = Math.max(0, lo - 5); }
  const pad = (hi - lo) * 0.15; lo = Math.max(0, lo - pad); hi += pad;
  const X = i => pl + (pts.length === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (pts.length - 1));
  const Y = v => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const area = `${d} L${X(pts.length - 1).toFixed(1)},${H - pb} L${X(0).toFixed(1)},${H - pb} Z`;
  const ticks = [lo, (lo + hi) / 2, hi];
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gewichtsverlauf">
    <defs><linearGradient id="limeFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${accentOf().c}" stop-opacity=".35"/><stop offset="1" stop-color="${accentOf().c}" stop-opacity="0"/></linearGradient></defs>
    ${ticks.map(v => `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}"/><text x="0" y="${Y(v) + 4}">${Math.round(v)}</text>`).join('')}
    <path class="area" d="${area}"/><path class="line" d="${d}"/>
    ${pts.map((p, i) => `<circle class="pt" cx="${X(i)}" cy="${Y(p.y)}" r="4"/>`).join('')}
    <text x="${pl}" y="${H - 4}">${fmtDate(pts[0].x)}</text><text x="${W - pr}" y="${H - 4}" text-anchor="end">${fmtDate(pts[pts.length - 1].x)}</text>
  </svg>`;
}

// ---------- Start ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
// Beim Öffnen immer auf Home starten
if (location.hash !== '#/home') history.replaceState(null, '', '#/home');
window.__appLoaded = true; // alle Dateien geladen – Notfall-Anzeige in index.html wartet jetzt länger
view.innerHTML = '<div class="empty muted">Lädt …</div>';
const boot = await db.init();
needsLogin = boot.needsLogin;
db.onSaved(schedulePublish);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && route.last === 'home') refreshPartner(); });
db.onChange(() => { if ($('#sheet').hidden && route.last !== 'training' && !document.activeElement?.matches('textarea, input')) route(); });
db.onSync(updateSyncDot);
route();
window.__appStarted = true;
