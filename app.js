import { EXERCISES, GROUPS } from './exercises.js';
import { pictoSvg } from './pictograms.js';
import { GOALS, LEVELS, WEEKDAYS, generatePlan, recommend, exerciseTargets, fmtKg, e1rm, exerciseById } from './coach.js';
import * as db from './store.js';

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PROFILE_COLORS = ['#C9AE86', '#C98F8A', '#8DA9B9', '#98B092', '#A99BBE', '#C69878'];
const ICON = {
  check: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  plus: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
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
};

let timers = [];
function clearTimers() { timers.forEach(clearInterval); timers = []; }

// ---------- Hilfen ----------
const ex = id => exerciseById(id, db.customExercises());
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
  return `${sets.length} × ${reps} · ${fmtKg(w)} kg`;
}
function goalOf() { const p = db.plan(); return { goal: p?.goal || 'fitness', level: p?.level || 'fortgeschritten' }; }

// ---------- Sheet ----------
function openSheet(html, onMount) {
  const s = $('#sheet');
  s.innerHTML = `<div class="sheet-body" role="dialog" aria-modal="true">${html}</div>`;
  s.hidden = false;
  document.body.style.overflow = 'hidden';
  s.onclick = e => { if (e.target === s || e.target.closest('[data-close]')) closeSheet(); };
  onMount?.($('.sheet-body', s));
}
function closeSheet() {
  const s = $('#sheet'); s.hidden = true; s.innerHTML = ''; document.body.style.overflow = '';
  clearInterval(closeSheet._anim);
}

// ---------- Router ----------
const routes = { home: renderHome, training: renderTraining, uebungen: renderUebungen, plan: renderPlan, fortschritt: renderFortschritt };
function route() {
  clearTimers();
  closeSheet();
  if (needsLogin) { $('#tabbar').hidden = true; return renderLogin(); }
  if (!db.activeProfile()) { $('#tabbar').hidden = true; return renderWelcome(); }
  const name = (location.hash.replace('#/', '') || 'home').split('?')[0];
  const fn = routes[name] || renderHome;
  $('#tabbar').hidden = name === 'training';
  $$('#tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === name));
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
      <p class="eyebrow">Dein Trainingstagebuch</p>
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
      <p class="eyebrow">Dein Trainingstagebuch</p>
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
    ${cloud ? `
    <div class="row" style="gap:12px;margin-bottom:6px"><span class="avatar" style="background:${act.color}">${esc(act.name[0]?.toUpperCase())}</span><div><div class="h-display h-lg">${esc(act.name)}</div><div class="small muted">${esc(db.currentUser()?.email)}</div></div></div>
    <div class="info-box section" style="margin-top:12px"><b>${{ ok: 'Synchronisiert', pending: 'Wird gespeichert', offline: 'Offline', error: 'Fehler beim Hochladen' }[db.syncStatus()]}</b><br><span class="muted small">${SYNC_TEXT[db.syncStatus()]}</span></div>
    <button class="btn btn-ghost btn-block section" id="logout">Abmelden</button>
    <div class="err" id="lerr"></div>` : `
    <h2 class="h-display h-lg" style="margin-bottom:14px">Wer trainiert?</h2>
    <div class="profile-pick">
      ${db.profiles().map(p => `<button data-id="${p.id}"><span class="avatar" style="background:${p.color}">${esc(p.name[0]?.toUpperCase())}</span>${esc(p.name)}${p.id === act.id ? '<span class="tag" style="margin-left:auto">aktiv</span>' : ''}</button>`).join('')}
    </div>
    <div class="section"><p class="eyebrow">Neues Profil</p>
      <div class="row"><input id="np" class="input" style="flex:1" placeholder="Name" maxlength="20" autocomplete="off"><button class="btn btn-sm" id="npadd">${ICON.plus}</button></div>
      <div class="err" id="nperr"></div>
    </div>`}
    <div class="section"><p class="eyebrow">Daten</p>
      <div class="row"><button class="btn btn-sm btn-ghost" id="exp">Sicherung herunterladen</button><label class="btn btn-sm btn-ghost">Sicherung laden<input type="file" id="imp" accept="application/json" hidden></label></div>
      <p class="small muted" style="margin-top:10px">${cloud ? 'Deine Daten liegen geschützt in deinem Konto und sind auf allen Geräten gleich.' : 'Lokaler Modus: Die Daten liegen nur auf diesem Gerät.'}</p>
    </div>`, body => {
    $('#logout', body)?.addEventListener('click', async () => {
      if (!confirm('Abmelden? Auf diesem Gerät werden die Daten entfernt, in deinem Konto bleiben sie erhalten.')) return;
      try { await db.signOut(); needsLogin = true; closeSheet(); route(); }
      catch (e) { $('#lerr', body).textContent = e.message; }
    });
    if (cloud) bindData(body); else bindProfiles(body);
  });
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
  $('#exp', body).onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([db.exportJson()], { type: 'application/json' }));
    a.download = `gymlog-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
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
    <button class="avatar" id="avatar" style="background:${p.color}" aria-label="${db.cloudEnabled ? 'Konto' : 'Profil wechseln'}" data-sync="${db.cloudEnabled ? db.syncStatus() : ''}">${esc(p.name[0]?.toUpperCase())}</button>
  </div>`;
}
function bindTop() { $('#avatar')?.addEventListener('click', profileSheet); }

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
  const volume = weekSessions.reduce((a, s) => a + s.entries.reduce((b, e) => b + e.sets.filter(x => x.done).reduce((c, x) => c + (x.w || 0) * (x.r || 0), 0), 0), 0);
  const hour = new Date().getHours();
  const greet = hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Hallo' : 'Guten Abend';

  let hero;
  if (active) {
    const t = active.templateId && plan?.templates[active.templateId];
    hero = heroHtml(active.entries.map(e => e.exId), 'Läuft gerade', t?.name || 'Freies Training', `<button class="btn btn-lime btn-block" id="resume">${ICON.play} Training fortsetzen</button>`);
  } else if (!plan) {
    hero = `<div class="hero hero-rest"><span class="tag">Erster Schritt</span><h2 class="h-display h-xl" style="margin:14px 0 8px">Dein Plan<br>wartet.</h2><p class="muted" style="margin:0 0 16px">Ziel wählen, Trainingstage festlegen – den Rest übernimmt die App.</p><a class="btn btn-lime btn-block" href="#/plan">Plan erstellen</a></div>`;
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
    </div>`;

  view.innerHTML = `
    ${topBar(`${greet},<br><span class="lime">${esc(p.name)}</span>`, fmtDateLong(new Date()))}
    ${hero}
    ${quick}
    <div class="section">
      <div class="section-head"><h2 class="h-display h-md">Diese Woche</h2><a class="small muted" href="#/plan">Plan ›</a></div>
      <div class="week">${WEEKDAYS.map((d, i) => {
        const date = new Date(wk); date.setDate(wk.getDate() + i);
        const done = sessions.some(s => sameDay(s.date, date));
        return `<div class="day ${plan?.week?.[i] ? 'planned' : ''} ${done ? 'done' : ''} ${i === ti ? 'today' : ''}"><div class="d">${d}</div><div class="n">${date.getDate()}</div><div class="pip"></div></div>`;
      }).join('')}</div>
    </div>
    <div class="section stats">
      <div class="stat"><div class="v">${weekSessions.length}<span class="muted" style="font-size:18px">/${plannedCount || '–'}</span></div><div class="l">Einheiten</div></div>
      <div class="stat"><div class="v">${(volume / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })}<span class="muted" style="font-size:18px"> t</span></div><div class="l">Bewegt diese Woche</div></div>
      <div class="stat"><div class="v">${sessions.length}</div><div class="l">Trainings gesamt</div></div>
    </div>
    ${sessions.length ? `<div class="section"><div class="section-head"><h2 class="h-display h-md">Zuletzt</h2><a class="small muted" href="#/fortschritt" id="allTrainings">Alle Trainings ›</a></div><div class="stack">
      ${sessions.slice(-3).reverse().map(s => `<button class="card row between" data-sid="${s.id}" style="text-align:left"><div><div style="font-weight:600">${esc(sessionName(s))}</div><div class="small muted">${fmtDate(s.date)} · ${s.entries.length} Übungen</div></div><div class="thumbs">${s.entries.slice(0, 4).map(e => img(ex(e.exId))).join('')}</div></button>`).join('')}
    </div></div>` : ''}`;
  $$('[data-sid]').forEach(b => b.onclick = () => sessionSheet(b.dataset.sid));
  $('#allTrainings')?.addEventListener('click', () => { progTab = 'trainings'; });
  bindTop();
  $('#resume')?.addEventListener('click', () => go('training'));
  $('#start')?.addEventListener('click', e => startSession(e.currentTarget.dataset.tpl));
  $('#freeStart')?.addEventListener('click', startFree);
  $('#otherTpl')?.addEventListener('click', pickTemplateSheet);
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
      <button class="btn btn-ghost btn-block" data-tpl="">Freies Training</button>
    </div>`, body => {
    $$('[data-tpl]', body).forEach(b => b.onclick = () => { closeSheet(); if (b.dataset.tpl) startSession(b.dataset.tpl); else startFree(); });
  });
}

// ---------- Training ----------
function newEntry(exId) {
  const e = ex(exId);
  const { goal, level } = goalOf();
  const rec = recommend(e, db.historyFor(exId), goal, level);
  if (e.type === 'cardio') return { exId, sets: [{ min: rec.minutes, lvl: rec.level ?? '', done: false }] };
  const n = rec.sets || exerciseTargets(e, goal, level).sets;
  return { exId, sets: Array.from({ length: n }, () => ({ w: rec.weight ?? '', r: rec.reps ?? '', done: false })) };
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
  const title = (s.templateId && plan?.templates[s.templateId]?.name) || 'Freies Training';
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
  if (prefs.restTimer && s.rest && !s.rest.end) showRest(s); else stopRest();

  $('#back').onclick = () => go('home');
  $('#ttoggle').onclick = () => {
    prefs.restTimer = !prefs.restTimer; savePrefs();
    if (!prefs.restTimer) { delete s.rest; db.saveSession(s); }
    renderTraining();
  };
  $('#addex').onclick = () => exercisePicker(ids => {
    ids.forEach(id => s.entries.push(newEntry(id))); db.saveSession(s); renderTraining();
    requestAnimationFrame(() => $$('.ex-block').pop()?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, s.entries.map(e => e.exId), 'Hinzufügen', true);
  $('#discard').onclick = () => { if (confirm('Training wirklich verwerfen? Die Einträge dieser Einheit werden gelöscht.')) { db.deleteSession(s.id); stopRest(); go('home'); } };
  $('#finish').onclick = () => finishSession(s);

  const blocks = $('#blocks');
  blocks.oninput = e => {
    const inp = e.target.closest('input[data-f]'); if (!inp) return;
    const { ei, si, f } = inp.dataset;
    s.entries[ei].sets[si][f] = inp.value === '' ? '' : Number(inp.value.replace(',', '.'));
    db.saveSession(s);
  };
  blocks.onclick = e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const { a, ei, si, f } = b.dataset;
    const entry = s.entries[ei]; const exObj = ex(entry.exId);
    if (a === 'inc' || a === 'dec') {
      const set = entry.sets[si];
      const step = f === 'w' ? (exObj.step || 2.5) : 1;
      const cur = Number(set[f]) || 0;
      set[f] = Math.max(0, Math.round((cur + (a === 'inc' ? step : -step)) * 100) / 100);
      $(`input[data-ei="${ei}"][data-si="${si}"][data-f="${f}"]`).value = set[f];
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
        if (prefs.restTimer && exObj.type !== 'cardio') s.rest = { at: Date.now(), target: exerciseTargets(exObj, goal, level).rest };
      } else { delete set.rest; delete set.at; }
      db.saveSession(s);
      if (set.rest || !set.done) { renderTraining(); return; }
      b.classList.toggle('on', set.done);
      b.closest('.set-row').classList.toggle('done', set.done);
      const blk = b.closest('.ex-block'); blk.classList.toggle('complete', entry.sets.every(x => x.done));
      const d = s.entries.reduce((x, en) => x + en.sets.filter(y => y.done).length, 0);
      $('#prog').style.width = `${d / s.entries.reduce((x, en) => x + en.sets.length, 0) * 100}%`;
      if (s.rest) showRest(s); else stopRest();
    } else if (a === 'addset') {
      const last = entry.sets[entry.sets.length - 1] || {};
      entry.sets.push(exObj.type === 'cardio' ? { min: last.min ?? '', lvl: last.lvl ?? '', done: false } : { w: last.w ?? '', r: last.r ?? '', done: false });
      db.saveSession(s); renderTraining();
    } else if (a === 'delset') {
      entry.sets.pop(); if (!entry.sets.length) s.entries.splice(ei, 1);
      db.saveSession(s); renderTraining();
    } else if (a === 'info') {
      exerciseSheet(entry.exId);
    }
  };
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
  const targetTxt = cardio ? '' : `<div class="small muted" style="margin-top:4px">Ziel: ${rec.sets || ''} × ${rec.repMin}–${rec.repMax} Wdh · ${rec.rest} s Pause</div>`;
  const f1 = cardio ? 'min' : 'w', f2 = cardio ? 'lvl' : 'r';
  const l1 = cardio ? 'Minuten' : 'Gewicht kg', l2 = cardio ? 'Stufe' : 'Wdh';
  return `<div class="ex-block ${e.sets.length && e.sets.every(x => x.done) ? 'complete' : ''}">
    <div class="ex-top">
      <button class="ex-thumb" data-a="info" data-ei="${i}" aria-label="Details zu ${esc(exObj.name)}">${img(exObj)}</button>
      <div><h3 class="ex-title">${esc(exObj.name)}</h3><div class="last-time">${lastTxt}</div>${targetTxt}</div>
    </div>
    <div class="coach ${rec.kind}"><span class="badge">${badge}</span><span>${esc(rec.text)}</span></div>
    <div class="sets">
      <div class="set-head"><span>#</span><span style="text-align:center">${l1}</span><span style="text-align:center">${l2}</span><span></span></div>
      ${e.sets.map((st, si) => `${st.rest ? `<div class="rest-note">${ICON.clock} ${fmtSec(st.rest)} min Pause</div>` : ''}<div class="set-row ${st.done ? 'done' : ''}">
        <span class="set-no">${si + 1}</span>
        ${stepper(i, si, f1, st[f1])}
        ${stepper(i, si, f2, st[f2])}
        <button class="check ${st.done ? 'on' : ''}" data-a="done" data-ei="${i}" data-si="${si}" aria-label="Satz ${si + 1} erledigt">${ICON.check}</button>
      </div>`).join('')}
      <div class="set-actions">
        <button class="btn btn-sm" data-a="addset" data-ei="${i}">${ICON.plus} Satz</button>
        <button class="btn btn-sm btn-ghost" data-a="delset" data-ei="${i}">− Satz</button>
      </div>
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
  el.innerHTML = `<div><div class="small" style="font-weight:700">Pause · Ziel ${fmtSec(s.rest.target)} min</div><div class="t" id="rt"></div></div><div class="bar"><i id="rb"></i></div><button id="rend">Pause beenden</button>`;
  document.body.appendChild(el);
  let buzzed = Date.now() - s.rest.at >= s.rest.target * 1000;
  const upd = () => {
    const sec = (Date.now() - s.rest.at) / 1000;
    $('#rt').textContent = `${fmtSec(sec)} min`;
    $('#rb').style.width = `${Math.min(100, sec / s.rest.target * 100)}%`;
    el.classList.toggle('over', sec >= s.rest.target);
    if (!buzzed && sec >= s.rest.target) { buzzed = true; navigator.vibrate?.([200, 100, 200]); toast('Pause geschafft – nächster Satz'); }
  };
  $('#rend', el).onclick = () => { s.rest.end = Date.now(); db.saveSession(s); stopRest(); toast(`Pause: ${fmtSec((s.rest.end - s.rest.at) / 1000)} min`); };
  upd(); restTimer = setInterval(upd, 250);
}
function stopRest() { clearInterval(restTimer); $('#rest')?.remove(); }

function finishSession(s) {
  const done = s.entries.reduce((a, e) => a + e.sets.filter(x => x.done).length, 0);
  if (!done) { toast('Hake mindestens einen Satz ab'); return; }
  s.entries = s.entries.filter(e => e.sets.some(x => x.done));
  s.finished = true; s.end = new Date().toISOString();
  db.saveSession(s);
  stopRest();
  const vol = s.entries.reduce((a, e) => a + e.sets.filter(x => x.done).reduce((b, x) => b + (x.w || 0) * (x.r || 0), 0), 0);
  const mins = Math.round((new Date(s.end) - new Date(s.date)) / 60000);
  const prs = s.entries.filter(e => {
    const prev = db.historyFor(e.exId, s.id);
    const w = Math.max(...e.sets.filter(x => x.done).map(x => x.w || 0));
    return w > 0 && prev.length && w > Math.max(...prev.flatMap(h => h.sets.map(x => x.w || 0)));
  });
  route.after = () => openSheet(`<div class="sheet-grip"></div>
    <span class="tag">Geschafft</span>
    <h2 class="h-display h-xl" style="margin:12px 0 16px">Starke<br>Einheit.</h2>
    <div class="stats"><div class="stat"><div class="v">${mins}</div><div class="l">Minuten</div></div><div class="stat"><div class="v">${done}</div><div class="l">Sätze</div></div><div class="stat"><div class="v">${(vol / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} t</div><div class="l">Bewegt</div></div></div>
    ${prs.length ? `<div class="section"><p class="eyebrow">Neue Bestwerte</p>${prs.map(e => `<div class="pr-row">${img(ex(e.exId))}<div style="font-weight:600">${esc(ex(e.exId).name)}</div><div class="num lime" style="font-size:22px">${fmtKg(Math.max(...e.sets.map(x => x.w || 0)))} kg</div></div>`).join('')}</div>` : ''}
    <button class="btn btn-lime btn-block section" data-close>Schließen</button>`);
  go('home');
}

// ---------- Übungen ----------
let exFilter = 'alle', exQuery = '';
function renderUebungen() {
  view.innerHTML = `
    ${topBar('Übungen', `${allExercises().length} im Katalog`)}
    <div class="search-wrap">${ICON.search}<input class="search" id="q" placeholder="Beinpresse" value="${esc(exQuery)}" autocomplete="off" aria-label="Übung suchen"></div>
    <div class="chips" id="chips">
      <button class="chip ${exFilter === 'alle' ? 'on' : ''}" data-g="alle">Alle</button>
      ${Object.entries(GROUPS).map(([k, g]) => `<button class="chip ${exFilter === k ? 'on' : ''}" data-g="${k}"><span class="dot" style="background:${g.color}"></span>${g.label}</button>`).join('')}
    </div>
    <div class="grid2 section" id="exgrid" style="margin-top:14px"></div>`;
  bindTop();
  const draw = () => {
    const q = exQuery.toLowerCase();
    const list = allExercises().filter(e => (exFilter === 'alle' || e.group === exFilter) && e.name.toLowerCase().includes(q));
    $('#exgrid').innerHTML = list.map(e => {
      const cur = currentLabel(e);
      const g = GROUPS[e.group];
      return `<button class="ex-card" data-id="${e.id}">${img(e)}<span class="grp" style="background:${g.color}">${g.label}</span>${cur ? `<span class="cur">${esc(cur.main)}</span>` : ''}<div class="meta"><div class="name">${esc(e.name)}</div>${cur ? `<div class="last">${esc(cur.sub)}</div>` : ''}</div></button>`;
    }).join('') + `<button class="ex-card add" id="addcustom"><div style="text-align:center">${ICON.plus}<div class="small" style="margin-top:6px">Eigene Übung</div></div></button>`;
    $$('#exgrid [data-id]').forEach(b => b.onclick = () => exerciseSheet(b.dataset.id));
    $('#addcustom').onclick = customExerciseSheet;
  };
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
    <div class="sheet-hero">${img(e)}<button class="icon-btn close" data-close aria-label="Schließen">${ICON.x}</button></div>
    <span class="tag" style="background:${GROUPS[e.group].color}">${GROUPS[e.group].label}${e.equip ? ` · ${esc(e.equip)}` : ''}</span>
    <h2 class="h-display h-xl" style="margin:10px 0 14px">${esc(e.name)}</h2>
    <div class="kv">
      ${e.type === 'cardio'
        ? `<div><b>${t.minutes}</b><span>Minuten</span></div><div><b>${hist.length}</b><span>Einheiten</span></div><div><b>${hist[0] ? fmtDate(hist[0].date) : '–'}</b><span>Zuletzt</span></div>`
        : `<div><b>${t.sets}</b><span>Sätze</span></div><div><b>${t.repMin}–${t.repMax}</b><span>Wdh</span></div><div><b>${best ? fmtKg(best) : '–'}</b><span>Bestwert kg</span></div>`}
    </div>
    ${hist.length > 1 && e.type !== 'cardio' ? `<div class="section card">${lineChart(hist.slice().reverse().map(h => ({ x: h.date, y: Math.max(...h.sets.map(s => s.w || 0)) })))}</div>` : ''}
    <div class="section"><p class="eyebrow">Verlauf</p>
      ${hist.length ? hist.slice(0, 8).map(h => `<div class="pr-row" style="grid-template-columns:70px 1fr"><span class="muted small">${fmtDate(h.date)}</span><span>${esc(setsSummary(h.sets, e))}</span></div>`).join('') : '<p class="muted small">Noch keine Einträge. Nach dem ersten Training siehst du hier deinen Verlauf.</p>'}
    </div>
    ${active && !active.entries.some(x => x.exId === id) ? `<button class="btn btn-lime btn-block section" id="addto">${ICON.plus} Zum laufenden Training</button>` : ''}`, body => {
    $('#addto', body)?.addEventListener('click', () => {
      active.entries.push(newEntry(id)); db.saveSession(active); closeSheet(); go('training');
    });
  });
}

// Aktueller Stand einer Übung: höchstes Gewicht der letzten Einheit.
function currentLabel(e) {
  const last = db.historyFor(e.id)[0];
  if (!last) return null;
  if (e.type === 'cardio') return { main: `${last.sets[0]?.min || 0} min`, sub: fmtDate(last.date) };
  const w = Math.max(...last.sets.map(s => s.w || 0));
  const r = Math.max(...last.sets.filter(s => (s.w || 0) === w).map(s => s.r || 0));
  return { main: w ? `${fmtKg(w)} kg` : 'Körpergewicht', sub: `× ${r} · ${fmtDate(last.date)}` };
}

// Auswahl von Übungen. onPick bekommt die IDs in der gewählten Reihenfolge.
// single = true: ein Tippen wählt die Übung sofort (für das laufende Training).
function exercisePicker(onPick, exclude = [], cta = 'Hinzufügen', single = false) {
  let g = 'alle';
  const picked = [];
  openSheet(`<div class="sheet-grip"></div>
    <div class="row between" style="margin-bottom:12px"><h2 class="h-display h-lg">${single ? 'Was machst du jetzt?' : 'Übungen wählen'}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICON.x}</button></div>
    <div class="search-wrap">${ICON.search}<input class="search" id="pq" placeholder="Latzug" autocomplete="off" aria-label="Übung suchen"></div>
    <div class="chips" id="pchips"><button class="chip on" data-g="alle">Alle</button>${Object.entries(GROUPS).map(([k, v]) => `<button class="chip" data-g="${k}"><span class="dot" style="background:${v.color}"></span>${v.label}</button>`).join('')}</div>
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
      $('#plist', body).innerHTML = allExercises().filter(e => !exclude.includes(e.id) && (g === 'alle' || e.group === g) && e.name.toLowerCase().includes(q))
        .map(e => {
          const cur = currentLabel(e);
          const n = picked.indexOf(e.id) + 1;
          return `<button class="pick ${n ? 'on' : ''}" data-id="${e.id}">${img(e)}<span class="pick-n">${n || ''}</span>
            <span class="pick-name">${esc(e.name)}</span>
            <span class="pick-cur">${cur ? `<b>${esc(cur.main)}</b> ${esc(cur.sub)}` : '<span class="muted">Noch nicht gemacht</span>'}</span></button>`;
        }).join('');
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

function customExerciseSheet() {
  openSheet(`<div class="sheet-grip"></div><h2 class="h-display h-lg" style="margin-bottom:14px">Eigene Übung</h2>
    <div class="field"><label for="cn">Name</label><input id="cn" class="input" placeholder="Hip Thrust" maxlength="40" autocomplete="off"></div>
    <div class="field"><label for="cg">Muskelgruppe</label><select id="cg" class="select">${Object.entries(GROUPS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></div>
    <div class="field"><label>Art</label><div class="seg" id="ct"><button class="on" data-v="kraft">Kraft</button><button data-v="cardio">Cardio</button></div></div>
    <div class="field"><label>Kleinster Gewichtssprung</label><div class="seg" id="cs"><button data-v="1">1 kg</button><button class="on" data-v="2.5">2,5 kg</button><button data-v="5">5 kg</button></div></div>
    <div class="field"><label>Foto vom Gerät (optional)</label><input type="file" id="cp" accept="image/*" capture="environment" class="small"></div>
    <div class="err" id="cerr"></div>
    <button class="btn btn-lime btn-block" id="csave">Speichern</button>`, body => {
    let type = 'kraft', step = 2.5, photo = null;
    $$('#ct button', body).forEach(b => b.onclick = () => { type = b.dataset.v; $$('#ct button', body).forEach(x => x.classList.toggle('on', x === b)); });
    $$('#cs button', body).forEach(b => b.onclick = () => { step = Number(b.dataset.v); $$('#cs button', body).forEach(x => x.classList.toggle('on', x === b)); });
    $('#cn', body).oninput = () => $('#cerr', body).textContent = '';
    $('#cp', body).onchange = async e => { const f = e.target.files[0]; if (f) photo = await shrinkImage(f, 480); };
    $('#csave', body).onclick = () => {
      const name = $('#cn', body).value.trim();
      if (!name) { $('#cerr', body).textContent = 'Gib einen Namen ein.'; return; }
      const group = $('#cg', body).value;
      db.addCustomExercise({ id: 'c_' + db.uid(), name, group: type === 'cardio' ? 'cardio' : group, type, step, photo, custom: true });
      closeSheet(); toast('Übung gespeichert'); renderUebungen();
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
  if (!plan || renderPlan.wizard) return renderWizard(plan);
  const g = GOALS[plan.goal];
  const ti = todayIdx();
  const sample = exerciseTargets({ type: 'kraft', compound: true }, plan.goal, plan.level);
  const iso = exerciseTargets({ type: 'kraft' }, plan.goal, plan.level);
  view.innerHTML = `
    ${topBar('Dein Plan', `${plan.days} Tage · ${LEVELS[plan.level].label}`)}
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
    <button class="btn btn-ghost btn-block section" id="replan">Ziel oder Tage ändern</button>`;
  bindTop();
  $$('[data-day]').forEach(b => b.onclick = () => daySheet(Number(b.dataset.day)));
  $$('[data-tpl]').forEach(b => b.onclick = () => templateSheet(b.dataset.tpl));
  $('#replan').onclick = () => { renderPlan.wizard = true; renderPlan(); };
}

function renderWizard(existing) {
  const st = { goal: existing?.goal || 'muskelaufbau', level: existing?.level || 'einsteiger', days: existing?.days || 3, weekdays: existing?.weekdays ? [...existing.weekdays] : [0, 2, 4] };
  const draw = () => {
    view.innerHTML = `
      ${topBar('Plan<br><span class="lime">erstellen</span>', 'In drei Schritten')}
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
    bindTop();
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
      ${t.items.map((it, i) => { const e = ex(it.exId); const tg = exerciseTargets(e, plan.goal, plan.level); return `<div class="tpl-item">${img(e)}<div><div style="font-weight:600">${esc(e.name)}</div><div class="small muted">${e.type === 'cardio' ? `${tg.minutes} min` : `${tg.sets} × ${tg.repMin}–${tg.repMax} Wdh`}</div></div>
        <div class="row" style="gap:4px"><button class="icon-btn" data-up="${i}" aria-label="nach oben">${ICON.up}</button><button class="icon-btn" data-down="${i}" aria-label="nach unten">${ICON.down}</button><button class="icon-btn" data-del="${i}" aria-label="entfernen" style="color:var(--hot)">${ICON.trash}</button></div></div>`; }).join('')}
      <button class="btn btn-ghost btn-block section" id="tadd">${ICON.plus} Übung hinzufügen</button>`;
    const saveDraw = () => { db.setPlan(plan); draw(body); };
    $$('[data-up]', body).forEach(b => b.onclick = () => { const i = +b.dataset.up; if (i > 0) { [t.items[i - 1], t.items[i]] = [t.items[i], t.items[i - 1]]; saveDraw(); } });
    $$('[data-down]', body).forEach(b => b.onclick = () => { const i = +b.dataset.down; if (i < t.items.length - 1) { [t.items[i + 1], t.items[i]] = [t.items[i], t.items[i + 1]]; saveDraw(); } });
    $$('[data-del]', body).forEach(b => b.onclick = () => { t.items.splice(+b.dataset.del, 1); saveDraw(); });
    $('#tadd', body).onclick = () => exercisePicker(ids => { ids.forEach(exId => t.items.push({ exId })); db.setPlan(plan); renderPlan(); templateSheet(id); }, t.items.map(x => x.exId));
  };
  openSheet('', body => draw(body));
  $('#sheet').onclick = e => { if (e.target.id === 'sheet' || e.target.closest('[data-close]')) { closeSheet(); renderPlan(); } };
}

// ---------- Fortschritt ----------
let progEx = null, progTab = 'trainings';
const sessionVolume = s => s.entries.reduce((b, en) => b + en.sets.filter(x => x.done).reduce((c, x) => c + (x.w || 0) * (x.r || 0), 0), 0);
const fmtTons = kg => `${(kg / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} t`;
const sessionName = s => (s.templateId && db.plan()?.templates[s.templateId]?.name) || 'Freies Training';
const sessionMinutes = s => s.end ? Math.max(1, Math.round((new Date(s.end) - new Date(s.date)) / 60000)) : null;

function renderFortschritt() {
  const sessions = db.sessions().filter(s => s.finished);
  if (!sessions.length) {
    view.innerHTML = `${topBar('Fortschritt', 'Deine Entwicklung')}<div class="hero hero-rest"><span class="tag">Noch leer</span><h2 class="h-display h-xl" style="margin:14px 0 8px">Erste Einheit<br>zählt.</h2><p class="muted" style="margin:0">Nach deinem ersten Training siehst du hier alle Trainings, Kurven, Bestwerte und dein Wochenvolumen.</p></div>`;
    bindTop(); return;
  }
  const seg = `<div class="seg" id="ptab" style="margin-bottom:14px"><button class="${progTab === 'trainings' ? 'on' : ''}" data-v="trainings">Trainings</button><button class="${progTab === 'statistik' ? 'on' : ''}" data-v="statistik">Statistik</button></div>`;
  const bindSeg = () => $$('#ptab button').forEach(b => b.onclick = () => { progTab = b.dataset.v; renderFortschritt(); });
  if (progTab === 'trainings') { renderTrainings(sessions, seg); bindSeg(); return; }

  const trained = [...new Set(sessions.flatMap(s => s.entries.map(e => e.exId)))].map(ex).filter(e => e && e.type !== 'cardio');
  if (!trained.length) {
    view.innerHTML = `${topBar('Fortschritt', `${sessions.length} Trainings`)}${seg}<div class="card"><p class="muted" style="margin:0">Die Statistik erscheint, sobald du eine Kraftübung trainiert hast.</p></div>`;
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
      .reduce((a, s) => a + s.entries.reduce((b, en) => b + en.sets.filter(x => x.done).reduce((c, x) => c + (x.w || 0) * (x.r || 0), 0), 0), 0);
  });
  const vmax = Math.max(1, ...vols);

  const prs = trained.map(t => {
    const all = db.historyFor(t.id).flatMap(h => h.sets);
    return { e: t, w: Math.max(0, ...all.map(s => s.w || 0)) };
  }).filter(x => x.w > 0).sort((a, b) => b.w - a.w);

  view.innerHTML = `
    ${topBar('Fortschritt', `${sessions.length} Trainings`)}
    ${seg}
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
    ${topBar('Fortschritt', `${sessions.length} Trainings`)}
    ${seg}
    ${[...byWeek.entries()].map(([k, list]) => {
      const from = new Date(k), to = new Date(k); to.setDate(to.getDate() + 6);
      const label = k === thisWeek ? 'Diese Woche' : k === thisWeek - 7 * 86400000 ? 'Letzte Woche' : `KW ${kw(from)}`;
      return `<div class="section" style="margin-top:18px">
        <div class="section-head"><h2 class="h-display h-md">${label}</h2><span class="small muted">${fmtDate(from)} – ${fmtDate(to)} · ${list.length} ${list.length === 1 ? 'Training' : 'Trainings'} · ${fmtTons(list.reduce((a, s) => a + sessionVolume(s), 0))}</span></div>
        <div class="stack">${list.map(s => {
          const d = new Date(s.date); const mins = sessionMinutes(s);
          const sets = s.entries.reduce((a, e) => a + e.sets.filter(x => x.done).length, 0);
          return `<button class="session-card" data-sid="${s.id}">
            <span class="cal"><span>${WEEKDAYS[todayIdx(d)]}</span><b>${d.getDate()}</b></span>
            <span><span class="sn">${esc(sessionName(s))}</span><span class="small muted">${mins ? `${mins} min · ` : ''}${s.entries.length} Übungen · ${sets} Sätze</span></span>
            <span class="thumbs">${s.entries.slice(0, 3).map(e => img(ex(e.exId))).join('')}</span>
          </button>`;
        }).join('')}</div>
      </div>`;
    }).join('')}`;
  bindTop();
  $$('[data-sid]').forEach(b => b.onclick = () => sessionSheet(b.dataset.sid));
}

function sessionSheet(id) {
  const s = db.sessions().find(x => x.id === id);
  if (!s) return;
  const sets = s.entries.flatMap(e => e.sets.filter(x => x.done));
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
    ${s.entries.map(e => {
      const exObj = ex(e.exId); if (!exObj) return '';
      const cardio = exObj.type === 'cardio';
      return `<div class="hist-ex">
        <div class="row" style="gap:10px;margin-bottom:6px">${img(exObj)}<b>${esc(exObj.name)}</b></div>
        ${e.sets.filter(x => x.done).map((x, i) => `<div class="hist-set"><span class="muted">${i + 1}</span><span>${cardio ? `${x.min || 0} min${x.lvl ? ` · Stufe ${x.lvl}` : ''}` : `${fmtKg(x.w)} kg × ${x.r || 0}`}</span><span class="muted small">${x.rest ? `${fmtSec(x.rest)} min Pause davor` : ''}</span></div>`).join('')}
      </div>`;
    }).join('')}
    <button class="btn btn-block btn-danger section" id="sdel" style="background:transparent">Training löschen</button>`, body => {
    $('#sdel', body).onclick = () => {
      if (!confirm('Dieses Training endgültig löschen? Die Werte fehlen danach auch im Verlauf und bei den Empfehlungen.')) return;
      db.deleteSession(id); closeSheet(); toast('Training gelöscht'); renderFortschritt();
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
    <defs><linearGradient id="limeFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9AE86" stop-opacity=".35"/><stop offset="1" stop-color="#C9AE86" stop-opacity="0"/></linearGradient></defs>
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
view.innerHTML = '<div class="empty muted">Lädt …</div>';
const boot = await db.init();
needsLogin = boot.needsLogin;
db.onChange(() => { if ($('#sheet').hidden && route.last !== 'training') route(); });
db.onSync(updateSyncDot);
route();
