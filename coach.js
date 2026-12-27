// Trainingslogik: Ziele, Planerstellung und Gewichtsempfehlungen.
// Grundlage: Doppelte Progression (erst Wiederholungen im Zielbereich steigern,
// dann Gewicht um den kleinsten Sprung erhöhen), Wiederholungsbereiche und
// Pausenzeiten nach gängigen Empfehlungen (u. a. ACSM-Positionspapier zur
// Progression im Krafttraining). Keine Steigerung, solange der Zielbereich
// nicht in allen Sätzen erreicht ist.

import { EXERCISES, OUTDOOR } from './exercises.js';

export const GOALS = {
  muskelaufbau: {
    label: 'Muskelaufbau', short: 'Masse & Kraft aufbauen',
    sets: 3, compound: [6, 10], isolation: [8, 12], rest: 90, restCompound: 120,
    cardio: { perSession: 10, note: '10 min locker zum Aufwärmen' },
    tip: 'Sätze bis 1–2 Wiederholungen vor dem Muskelversagen. Ausreichend Eiweiß und Schlaf.',
  },
  kraft: {
    label: 'Maximalkraft', short: 'Schwerer heben',
    sets: 4, compound: [4, 6], isolation: [6, 10], rest: 120, restCompound: 180,
    cardio: { perSession: 10, note: '10 min locker zum Aufwärmen' },
    tip: 'Lange Pausen, saubere Technik. Grundübungen stehen im Vordergrund.',
  },
  definition: {
    label: 'Definition', short: 'Straffen & formen',
    sets: 3, compound: [8, 12], isolation: [12, 15], rest: 60, restCompound: 90,
    cardio: { perSession: 20, note: '20 min moderat nach dem Krafttraining' },
    tip: 'Gewichte halten statt reduzieren – so bleibt die Muskulatur im Kaloriendefizit erhalten.',
  },
  fettabbau: {
    label: 'Fettabbau', short: 'Kalorien verbrennen',
    sets: 3, compound: [10, 15], isolation: [12, 20], rest: 45, restCompound: 60,
    cardio: { perSession: 30, note: '30 min Ausdauer im Fettstoffwechselbereich' },
    tip: 'Kurze Pausen, viel Bewegung. Entscheidend ist das Kaloriendefizit über die Ernährung.',
  },
  fitness: {
    label: 'Mischtraining', short: 'Fit & gesund',
    sets: 3, compound: [8, 12], isolation: [10, 15], rest: 75, restCompound: 90,
    cardio: { perSession: 15, note: '15 min Ausdauer' },
    tip: 'Ausgewogene Mischung aus Kraft und Ausdauer für Alltag und Gesundheit.',
  },
};

export const LEVELS = {
  einsteiger: { label: 'Einsteiger', short: 'unter 6 Monate', setDelta: -1, maxEx: 5 },
  fortgeschritten: { label: 'Fortgeschritten', short: '6+ Monate', setDelta: 0, maxEx: 6 },
};

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export { WEEKDAYS };

const DEFAULT_DAYS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5] };

const TEMPLATES = {
  ganz_a: { name: 'Ganzkörper A', ex: ['beinpresse', 'brustpresse', 'latzug_breit', 'schulterpresse', 'beinbeuger', 'rudern_eng', 'bauchmaschine'] },
  ganz_b: { name: 'Ganzkörper B', ex: ['kniebeuge_maschine', 'bankdruecken', 'rudern_breit', 'seitheben_kh', 'beinstrecker', 'latzug_eng', 'crunches'] },
  push:   { name: 'Push',         ex: ['bankdruecken', 'schraegbank', 'schulterpresse', 'butterfly', 'seitheben_kh', 'trizeps_kabel', 'dips_maschine'] },
  pull:   { name: 'Pull',         ex: ['latzug_breit', 'rudern_eng', 'latzug_eng', 'rudern_breit', 'bizeps_kabel', 'bizeps_kh', 'rueckenstrecker'] },
  beine:  { name: 'Beine',        ex: ['kniebeuge_maschine', 'beinpresse', 'beinbeuger', 'beinstrecker', 'waden', 'adduktoren', 'abduktoren'] },
  ober:   { name: 'Oberkörper',   ex: ['bankdruecken', 'latzug_breit', 'schulterpresse', 'rudern_eng', 'seitheben_geraet', 'bizeps_kabel', 'trizeps_kabel'] },
  unter:  { name: 'Unterkörper',  ex: ['kniebeuge_maschine', 'kreuzheben', 'beinbeuger', 'beinstrecker', 'waden', 'bauchmaschine', 'hueftbeuger'] },
};

function splitFor(days, level) {
  if (days <= 2) return ['ganz_a', 'ganz_b'];
  if (days === 3) return level === 'einsteiger' ? ['ganz_a', 'ganz_b', 'ganz_a'] : ['push', 'pull', 'beine'];
  if (days === 4) return ['ober', 'unter', 'ober', 'unter'];
  return ['push', 'pull', 'beine', 'ober', 'unter'];
}

const CARDIO_FOR_GOAL = { fettabbau: 'laufband', definition: 'stepper', fitness: 'fahrrad', muskelaufbau: 'rudergeraet', kraft: 'rudergeraet' };

export function exerciseTargets(ex, goalKey, levelKey) {
  const g = GOALS[goalKey] || GOALS.fitness;
  const l = LEVELS[levelKey] || LEVELS.fortgeschritten;
  if (ex.type === 'cardio') return { sets: 1, minutes: g.cardio.perSession };
  // Halteübungen (Plank, Seitstütz): Zielbereich in Sekunden
  if (ex.hold) return { sets: Math.max(2, g.sets + l.setDelta), repMin: 30, repMax: 60, rest: 60, hold: true };
  const range = ex.compound ? g.compound : g.isolation;
  return {
    sets: Math.max(2, g.sets + l.setDelta),
    repMin: range[0], repMax: range[1],
    rest: ex.compound ? g.restCompound : g.rest,
  };
}

// Erstellt einen Wochenplan aus Ziel, Erfahrung, Anzahl Tage und gewählten Wochentagen.
export function generatePlan({ goal, level, days, weekdays }) {
  const n = Math.min(5, Math.max(2, days));
  const chosen = (weekdays && weekdays.length === n) ? [...weekdays].sort() : DEFAULT_DAYS[n];
  const split = splitFor(n, level);
  const maxEx = (LEVELS[level] || LEVELS.fortgeschritten).maxEx;
  const templates = {};
  const week = {};
  split.forEach((key, i) => {
    if (!templates[key]) {
      const t = TEMPLATES[key];
      const items = t.ex.slice(0, maxEx).map(exId => ({ exId }));
      // Kreuzheben für Einsteiger durch Rückenstrecker ersetzen (Technik zuerst mit Trainer lernen).
      if (level === 'einsteiger') items.forEach(it => { if (it.exId === 'kreuzheben') it.exId = 'rueckenstrecker'; });
      const cardioId = CARDIO_FOR_GOAL[goal] || 'fahrrad';
      if (goal === 'fettabbau' || goal === 'definition') items.push({ exId: cardioId });
      else items.unshift({ exId: cardioId, warmup: true });
      templates[key] = { id: key, name: t.name, items };
    }
    week[chosen[i]] = key;
  });
  return { goal, level, days: n, weekdays: chosen, templates, week, created: new Date().toISOString() };
}

const DAY = 86400000;

function roundTo(w, step) { return Math.round(w / step) * step; }

// Liefert die Empfehlung für die nächste Einheit einer Übung.
// history: Liste vergangener Einträge (neueste zuerst): { date, sets:[{w,r}] }
export function recommend(ex, history, goalKey, levelKey, now = Date.now()) {
  const t = exerciseTargets(ex, goalKey, levelKey);
  if (ex.type === 'cardio') {
    const last = history[0];
    if (!last) return { kind: 'start', minutes: t.minutes, level: null, text: `Ziel: ${t.minutes} min in moderatem Tempo` };
    const s = last.sets[0] || {};
    const lastMin = s.min || 0;
    if (lastMin < t.minutes) {
      const next = Math.min(t.minutes, lastMin + Math.max(2, Math.round(lastMin * 0.1)));
      return { kind: 'up', minutes: next, level: s.lvl ?? null, text: `Dauer behutsam steigern auf ${next} min (max. ~10 % pro Woche)` };
    }
    return { kind: 'hold', minutes: t.minutes, level: s.lvl ?? null, text: `Zieldauer erreicht – Stufe/Tempo leicht erhöhen, wenn es sich locker anfühlt` };
  }

  // Bewusst leichtere Einheiten (Zyklus, wenig Schlaf, Deload) bremsen die Steigerung nicht aus
  if (history[0]?.light) { const real = history.filter(h => !h.light); if (real.length) history = real; }
  if (ex.hold) return recommendHold(ex, history, t);
  if (ex.bwOnly) return recommendBw(ex, history, t);
  const last = history[0];
  if (!last || !last.sets.length) {
    return {
      kind: 'start', weight: null, reps: t.repMin, sets: t.sets, ...t,
      text: `Erstes Mal: Gewicht wählen, mit dem ${t.repMin}–${t.repMax} Wdh. sauber gehen und noch 2 Wdh. „im Tank“ bleiben`,
    };
  }

  const step = ex.step || 2.5;
  const lastW = Math.max(...last.sets.map(s => s.w || 0));
  const top = last.sets.filter(s => (s.w || 0) === lastW);
  const daysSince = (now - new Date(last.date).getTime()) / DAY;

  if (daysSince > 21 && lastW > 0) {
    const w = Math.max(0, roundTo(lastW * 0.9, step));
    return { kind: 'comeback', weight: w, reps: t.repMin, ...t, lastW,
      text: `Längere Pause (${Math.round(daysSince)} Tage): mit ~90 % wieder einsteigen` };
  }

  const allTop = top.length >= Math.min(t.sets, last.sets.length) && top.every(s => (s.r || 0) >= t.repMax);
  const anyLow = top.some(s => (s.r || 0) < t.repMin);

  if (allTop) {
    const w = roundTo(lastW + step, step);
    return { kind: 'up', weight: w, reps: t.repMin, ...t, lastW,
      text: `Alle Sätze mit ${t.repMax}+ Wdh. geschafft – +${fmtKg(step)} kg, wieder bei ${t.repMin} Wdh. starten` };
  }

  if (anyLow) {
    const prev = history[1];
    const prevW = prev ? Math.max(...prev.sets.map(s => s.w || 0)) : null;
    const prevLow = prev && prevW === lastW && prev.sets.filter(s => (s.w || 0) === prevW).some(s => (s.r || 0) < t.repMin);
    if (prevLow) {
      const w = Math.max(0, roundTo(lastW * 0.9, step));
      return { kind: 'down', weight: w, reps: t.repMin, ...t, lastW,
        text: `Zweimal unter ${t.repMin} Wdh. – Gewicht etwas reduzieren und sauber in den Zielbereich kommen` };
    }
    return { kind: 'hold', weight: lastW, reps: t.repMin, ...t, lastW,
      text: `Gewicht halten und ${t.repMin}+ Wdh. in jedem Satz anpeilen` };
  }

  const minR = Math.min(...top.map(s => s.r || 0));
  return { kind: 'hold', weight: lastW, reps: Math.min(t.repMax, minR + 1), ...t, lastW,
    text: `Gewicht halten, +1 Wdh. pro Satz anpeilen (Ziel ${t.repMax})` };
}

// Halteübungen: erst die Haltezeit in 5-Sekunden-Schritten bis zum Ziel steigern,
// danach Zusatzgewicht (z. B. Hantelscheibe auf dem Rücken) und wieder bei 30 s beginnen.
function recommendHold(ex, history, t) {
  const last = history[0];
  if (!last || !last.sets.length) return { kind: 'start', weight: 0, reps: t.repMin, ...t,
    text: `Erstes Mal: so lange halten, wie die Haltung sauber bleibt – Ziel ${t.repMin}–${t.repMax} s` };
  const step = ex.step || 2.5;
  const lastW = Math.max(...last.sets.map(s => s.w || 0));
  const top = last.sets.filter(s => (s.w || 0) === lastW);
  const minR = Math.min(...top.map(s => s.r || 0));
  // Nur Eigengewicht: weiter über die Haltezeit steigern statt Zusatzgewicht
  if (ex.bwOnly && top.every(s => (s.r || 0) >= t.repMax)) return { kind: 'up', weight: 0, reps: Math.ceil((minR + 5) / 5) * 5, ...t, repMax: Math.max(t.repMax, minR + 5),
    text: `Alle Sätze ${t.repMax}+ s gehalten – ${Math.ceil((minR + 5) / 5) * 5} s anpeilen oder eine schwerere Variante probieren` };
  if (top.every(s => (s.r || 0) >= t.repMax)) return { kind: 'up', weight: lastW + step, reps: t.repMin, ...t, lastW,
    text: `Alle Sätze ${t.repMax} s gehalten – mit +${fmtKg(step)} kg Zusatzgewicht wieder bei ${t.repMin} s starten (oder schwerere Variante)` };
  const next = Math.min(t.repMax, Math.max(t.repMin, Math.ceil((minR + 5) / 5) * 5));
  return { kind: 'hold', weight: lastW, reps: next, ...t, lastW,
    text: `Haltezeit steigern: ${next} s pro Satz anpeilen (Ziel ${t.repMax} s)` };
}

// Nur mit Eigengewicht (z. B. Klimmzüge, Ab Roller): Fortschritt über Wiederholungen statt Gewicht
function recommendBw(ex, history, t) {
  const last = history[0];
  if (!last || !last.sets.length) return { kind: 'start', weight: 0, reps: t.repMin, sets: t.sets, ...t,
    text: `Erstes Mal: so viele saubere Wiederholungen wie möglich – Ziel ${t.repMin}–${t.repMax} pro Satz` };
  const reps = last.sets.map(s => s.r || 0);
  const minR = Math.min(...reps);
  if (minR >= t.repMax) return { kind: 'up', weight: 0, reps: minR + 1, ...t,
    text: `Alle Sätze mit ${t.repMax}+ Wdh. – weiter steigern: +1 Wdh. pro Satz oder ein Satz mehr. Ab ca. 20 Wdh. lohnt eine schwerere Variante.` };
  return { kind: 'hold', weight: 0, reps: Math.min(t.repMax, Math.max(t.repMin, minR + 1)), ...t,
    text: `+1 Wdh. pro Satz anpeilen (Ziel ${t.repMax} in jedem Satz)` };
}

// Stillstand: seit mindestens 3 Einheiten (über 10+ Tage) kein neues geschätztes Maximum
export function plateau(ex, history) {
  if (!ex || ex.type === 'cardio' || ex.hold) return null;
  const h = history.filter(x => !x.light);
  if (h.length < 4) return null;
  const best = x => Math.max(0, ...x.sets.map(s => e1rm(s.w, s.r)));
  let rec = 0, since = 0, recDate = null;
  h.slice().reverse().forEach(x => { const b = best(x); if (b > rec * 1.005) { rec = b; since = 0; recDate = x.date; } else since++; });
  if (since < 3 || !recDate) return null;
  const days = (new Date(h[0].date) - new Date(recDate)) / DAY;
  return days >= 10 ? { sessions: since, since: recDate, days: Math.round(days) } : null;
}

export function fmtKg(w) {
  if (w == null || w === '') return '–';
  return Number(w).toLocaleString('de-DE', { maximumFractionDigits: 2 });
}

// Geschätztes 1-Wiederholungs-Maximum (Epley-Formel) für Fortschrittskurven.
export function e1rm(w, r) {
  if (!w || !r) return 0;
  return r === 1 ? w : w * (1 + r / 30);
}

export function exerciseById(id, custom = []) {
  return EXERCISES.find(e => e.id === id) || OUTDOOR.find(e => e.id === id) || custom.find(e => e.id === id);
}
