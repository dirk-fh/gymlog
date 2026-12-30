// Ausdauer: Trainingszonen, Laufplan-Assistent und Import von GPX-/TCX-Dateien (z. B. aus Garmin Connect).
// Reine Rechenlogik ohne Oberfläche. Alles läuft im Browser – Dateien verlassen das Gerät nicht,
// gespeichert wird nur eine kompakte Zusammenfassung (Kennzahlen, Kilometer-Splits, grobe Strecke).

import { addDays, parseKey, diffDays } from './diary.js';

// ---------- Formatieren ----------
export const fmtPace = s => { if (!s || !isFinite(s)) return '–'; const t = Math.round(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
export const fmtDur = sec => {
  if (!sec && sec !== 0) return '–';
  const t = Math.round(sec), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
};
// „4:33“ → 273 s · „1:35:00“ → 5700 s · „95“ → 5700 s (Minuten)
export function parseDur(txt) {
  const p = String(txt || '').trim().replace(',', '.').split(':').map(x => parseFloat(x));
  if (!p.length || p.some(x => !isFinite(x) || x < 0)) return null;
  if (p.length === 1) return p[0] ? Math.round(p[0] * 60) : null;
  if (p.length === 2) return Math.round(p[0] * 60 + p[1]) || null;
  return Math.round(p[0] * 3600 + p[1] * 60 + p[2]) || null;
}
const kmTxt = km => String(Math.round(km * 10) / 10).replace('.', ',');

// ---------- Einheiten und Distanzen ----------
export const RUN_TYPES = {
  easy: { label: 'Locker', zone: 'Z2' },
  long: { label: 'Longrun', zone: 'Z2' },
  tempo: { label: 'Tempo / Schwelle', zone: 'Z4' },
  interval: { label: 'Intervalle', zone: 'Z5' },
  fartlek: { label: 'Fahrtspiel', zone: 'Z3' },
  recovery: { label: 'Regeneration', zone: 'Z1' },
  race: { label: 'Wettkampf', zone: 'RT' },
  test: { label: 'Test', zone: 'Z5' },
  other: { label: 'Einheit', zone: '' },
};
export const RACE_DISTS = [
  { k: '5', km: 5, label: '5 km' },
  { k: '10', km: 10, label: '10 km' },
  { k: 'hm', km: 21.0975, label: 'Halbmarathon' },
  { k: 'm', km: 42.195, label: 'Marathon' },
];
export const distLabel = km => RACE_DISTS.find(d => Math.abs(d.km - km) < 0.05)?.label || `${kmTxt(km)} km`;

// ---------- Zonen ----------
// Pace-Bereiche als Vielfaches der Schwellen-Pace, Puls als Anteil des Schwellenpulses
// (übliche Einteilung, wie sie auch Laufcoaches nutzen).
const ZONE_DEF = [
  { k: 'Z1', name: 'Regeneration', p: [1.28, 1.37], h: [0, 0.78], use: 'Ein- und Auslaufen, lockere Tage' },
  { k: 'Z2', name: 'Grundlage', p: [1.15, 1.26], h: [0.78, 0.87], use: 'Longruns, lockere Läufe' },
  { k: 'Z3', name: 'Zügiger Dauerlauf', p: [1.06, 1.11], h: [0.87, 0.93], use: 'Endbeschleunigung im Longrun' },
  { k: 'Z4', name: 'Schwelle', p: [0.96, 1.02], h: [0.98, 1.02], use: 'Tempoläufe' },
  { k: 'Z5', name: 'VO2max', p: [0.88, 0.93], h: [1.02, 1.1], use: 'Kurze Intervalle' },
];
// Renntempo-Puls je nach Distanz (Anteil Schwellenpuls)
const RT_HR = km => km <= 6 ? [1.0, 1.05] : km <= 12 ? [0.98, 1.02] : km <= 25 ? [0.95, 0.99] : [0.88, 0.94];

// Schwellen-Pace (s/km): eingetragen, sonst aus einem Wettkampf (Riegel-Formel, ~55 min Renndauer), sonst grob aus VO2max
export function thresholdPace(p = {}) {
  if (+p.thrPace > 120) return +p.thrPace;
  if (+p.raceKm > 0 && +p.raceSec > 0) {
    const d55 = +p.raceKm * Math.pow(3300 / +p.raceSec, 1 / 1.06);
    return Math.round(3300 / d55);
  }
  if (+p.vo2 >= 25) {
    // Daniels: VO2 = −4,6 + 0,182258·v + 0,000104·v² (v in m/min); Uhren-VO2max liegt meist zu hoch → 80 %
    const vo2 = 0.8 * +p.vo2, a = 0.000104, b = 0.182258, c = -4.6 - vo2;
    const v = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
    return Math.round(60000 / v);
  }
  return null;
}
export const thresholdHr = (p = {}) => +p.lthr || (+p.hfmax ? Math.round(0.88 * +p.hfmax) : null);
// Prognose für eine Distanz aus der Schwellen-Pace (Riegel)
export function predictSec(p, km) {
  const T = thresholdPace(p); if (!T) return null;
  return Math.round(3300 * Math.pow(km / (3300 / T), 1.06));
}
export function runZones(p = {}) {
  const T = thresholdPace(p), L = thresholdHr(p), max = +p.hfmax || null;
  return ZONE_DEF.map(z => ({
    k: z.k, name: z.name, use: z.use,
    pace: T ? [Math.round(T * z.p[0]), Math.round(T * z.p[1])] : null,
    hr: L ? [z.h[0] ? Math.round(L * z.h[0]) : null, z.k === 'Z5' ? (max || Math.round(L * z.h[1])) : Math.round(L * z.h[1])] : null,
  }));
}
// Pace und Puls für eine Zone; „RT“ = Renntempo aus Zielzeit
export function zoneTarget(p, zone, race = null) {
  if (zone === 'RT' && race?.pace) {
    const L = thresholdHr(p), f = RT_HR(race.km || 21);
    return { pace: [race.pace - 2, race.pace + 2], hr: L ? [Math.round(L * f[0]), Math.round(L * f[1])] : null };
  }
  const z = runZones(p).find(x => x.k === zone);
  return z ? { pace: z.pace, hr: z.hr } : { pace: null, hr: null };
}
// Zonengrenzen für die Auswertung des Pulses (lückenlos): Obergrenzen Z1–Z4
export function hrBounds(p = {}) {
  const L = thresholdHr(p); if (!L) return null;
  return [0.78, 0.87, 0.95, 1.02].map(f => Math.round(L * f));
}

// ---------- Laufplan-Assistent ----------
// o: { name, date (Event, YYYY-MM-DD), km, targetSec, profile, start (YYYY-MM-DD), days [0..6], longDay, qualDays [0..6],
//      hardDays [0..6] (z. B. Fußball), hardName, startLong (km) }
// Ergebnis: { meta, entries } – entries sind Trainingsplan-Einträge (kind: 'run') mit Datum.
const PEAK_LONG = km => km <= 6 ? 12 : km <= 12 ? 16 : km <= 25 ? 22 : 32;
const START_LONG = km => km <= 6 ? 8 : km <= 12 ? 10 : km <= 25 ? 14 : 20;
const round = (x, s = 1) => Math.round(x / s) * s;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function planWeeks(start, date) {
  const ws = k => addDays(k, -((parseKey(k).getDay() + 6) % 7));
  return Math.floor(diffDays(ws(start), ws(date)) / 7) + 1;
}

export function buildRunPlan(o) {
  const ws = k => addDays(k, -((parseKey(k).getDay() + 6) % 7));
  const start = ws(o.start), raceWs = ws(o.date);
  const N = Math.floor(diffDays(start, raceWs) / 7) + 1;
  if (N < 4) throw new Error('Bis zum Event sind es weniger als 4 Wochen – dafür lohnt sich kein eigener Plan.');
  if (N > 30) throw new Error('Plane höchstens 30 Wochen im Voraus. Wähle einen späteren Start.');
  const km = +o.km, P = o.profile || {};
  const T = thresholdPace(P);
  if (!T) throw new Error('Trag mindestens deine Schwellen-Pace, einen Wettkampf oder deine VO2max ein.');
  const raceSec = +o.targetSec || predictSec(P, km);
  const race = { km, pace: Math.round(raceSec / km) };
  const long = km >= 21;

  // Phasen
  const taper = N < 8 ? 1 : km >= 40 && N >= 14 ? 3 : long ? 2 : 1;
  const R = N - taper;
  let base, build;
  if (R < 6) { base = Math.ceil(R / 2); build = 0; } else { base = Math.round(R * 0.35); build = Math.round(R * 0.35); }
  const spec = R - base - build;
  const phaseOf = w => w <= base ? 'Grundlage' : w <= base + build ? 'Aufbau' : w <= R ? 'Wettkampfspezifisch' : 'Tapering';
  const deload = w => R > 4 && w <= R - 1 && w % 4 === 0;

  // Longrun-Steigerung bis zum Höhepunkt zwei Belastungswochen vor dem Tapering
  const peak = Math.max(PEAK_LONG(km), +o.startLong || 0);
  const L0 = clamp(+o.startLong || START_LONG(km), 5, peak);
  const loadWeeks = []; for (let w = 1; w <= R; w++) if (!deload(w)) loadWeeks.push(w);
  const longKm = {};
  loadWeeks.forEach((w, j) => { longKm[w] = round(L0 + (peak - L0) * Math.min(1, j / Math.max(1, loadWeeks.length - 3))); });
  for (let w = 1; w <= R; w++) if (deload(w)) longKm[w] = round((longKm[w - 1] || L0) * 0.75);
  const taperF = { 1: [0.45], 2: [0.65, 0.45], 3: [0.75, 0.6, 0.4] }[taper];
  for (let t = 0; t < taper; t++) longKm[R + 1 + t] = round(peak * taperF[t]);

  // Hilfen für Pace-/Puls-Texte
  const zt = z => zoneTarget(P, z, race);
  const pr = (z, slowEnd = false) => { const t = zt(z); if (!t.pace) return ''; return slowEnd ? fmtPace(t.pace[1]) : `${fmtPace(t.pace[0])}–${fmtPace(t.pace[1])}`; };
  const at = (z, off = 0) => { const t = zt(z); return t.pace ? fmtPace(Math.round((t.pace[0] + t.pace[1]) / 2) + off) : ''; };
  const RT = `@ ${fmtPace(race.pace)}`;

  // Tempo-Einheiten (Kilometer inkl. 2 km Ein- und 2 km Auslaufen; Trabpausen sind mit drin)
  const thr = (n, d, rest, slow = false) => ({ type: 'tempo', zone: 'Z4', main: n * d + (n - 1) * 0.4, desc: `${n}×${kmTxt(d)} km Z4 @ ${slow ? `${pr('Z4', true)} (Sub-Schwelle)` : at('Z4')}, ${rest}' Trabpause` });
  const vo2 = (n, m) => ({ type: 'interval', zone: 'Z5', main: n * m / 1000 + (n - 1) * 0.4, desc: `${n}×${m} m Z5 @ ${at('Z5')}, 400 m Trabpause` });
  const cont = d => ({ type: 'tempo', zone: 'Z4', main: d, desc: `${d} km Z4 am Stück @ ${at('Z4')}` });
  const fart = n => ({ type: 'fartlek', zone: 'Z3', main: n * 0.4, desc: `Fahrtspiel: ${n}×1' schnell (~${at('Z5')}) / 1' locker` });
  const rtReps = (n, d, faster = 0) => ({ type: 'tempo', zone: faster ? 'Z4' : 'RT', main: n * d + (n - 1) * 0.4, desc: `${n}×${kmTxt(d)} km ${faster ? `@ ${fmtPace(race.pace - faster)}` : `Renntempo ${RT}`}, 2' Trabpause` });
  const LIB = {
    Grundlage: [thr(3, 2, 2), thr(4, 2, 2), thr(3, 3, 3), vo2(5, 1000), thr(2, 4, 3), vo2(6, 1000)],
    Aufbau: [thr(3, 3, 3), vo2(5, 1600), thr(2, 5, 3), vo2(6, 1000), cont(8), thr(3, 3, 3)],
    Wettkampfspezifisch: long ? [thr(5, 2, 2), vo2(6, 1000), thr(2, 5, 3), vo2(8, 800)] : [rtReps(5, 1), vo2(8, 800), thr(3, 3, 3), rtReps(3, 2)],
  };
  const deloadQ = [fart(8), vo2(5, 1000), cont(6)];
  const second = [thr(4, 1.5, 1, true), thr(3, 2, 1.5, true), thr(5, 1.6, 1, true), thr(3, 2.5, 1.5, true)];

  // Longrun-Varianten
  const longVar = (ph, i, L) => {
    if (ph === 'Aufbau') return [null, `letzte 3 km Z3 @ ${at('Z3')}`, null, `letzte 5 km Z3 @ ${at('Z3')}`, long ? `darin 2×4 km Renntempo ${RT}` : null][i % 5];
    if (ph === 'Wettkampfspezifisch') {
      if (!long) return [`letzte 4 km Z3 @ ${at('Z3')}`, null, `letzte 5 km Z3 @ ${at('Z3')}`][i % 3];
      const a = round(L * 0.45), b = round(L * 0.55);
      return [`3×${round(L * 0.2)} km Renntempo ${RT}, dazwischen 1 km Z2`, `davon ${a} km Renntempo ${RT} in der Mitte`, `davon ${b} km Renntempo ${RT}`, `2×${round(L * 0.3)} km Renntempo ${RT}, 1 km Z2 Pause`][i % 4];
    }
    return null;
  };

  const hard = new Set(o.hardDays || []);
  const days = [...new Set(o.days)].sort((a, b) => a - b);
  const qual = (o.qualDays || []).filter(d => d !== o.longDay && days.includes(d)).slice(0, 2);
  const entries = [], phaseIdx = {};
  let testDone = false;
  const lastBuildDeload = (() => { let x = 0; for (let w = 1; w <= R; w++) if (deload(w) && phaseOf(w) !== 'Grundlage') x = w; return x; })();

  for (let w = 1; w <= N; w++) {
    const ph = phaseOf(w), dl = deload(w), wsK = addDays(start, (w - 1) * 7);
    phaseIdx[ph] = (phaseIdx[ph] ?? -1) + (dl ? 0 : 1);
    const pi = Math.max(0, phaseIdx[ph]);
    const L = longKm[w];
    const easyKm = clamp(round(L * (dl ? 0.45 : 0.5)), 5, long ? 12 : 10);
    const tempoTotal = main => round(4 + main);
    const label = `Woche ${w} · ${ph}${dl ? ' · Entlastung' : ''}`;
    for (const d of days) {
      const date = addDays(wsK, d);
      if (date >= o.date) continue; // ab dem Renntag nichts mehr außer dem Rennen
      if (date < o.start) continue;
      const beforeRace = addDays(date, 1) === o.date;
      const beforeHard = hard.has((d + 1) % 7);
      let r;
      if (beforeRace) r = { type: 'recovery', zone: 'Z1', km: 4, desc: 'Ganz locker + 4 Steigerungen – Beine wach machen' };
      else if (d === o.longDay) {
        const v = ph === 'Tapering' ? `darin ${w === N ? 3 : 5} km Renntempo ${RT}` : dl ? null : longVar(ph, pi, L);
        r = { type: 'long', zone: 'Z2', km: L, desc: v ? `Z2 ${at('Z2')}, ${v}` : `locker in Z2 · ${pr('Z2')}` };
      } else if (qual[0] === d) {
        let q;
        if (ph === 'Tapering') q = w === N ? rtReps(3, 1) : rtReps(4, 1, 10);
        else if (dl && w === lastBuildDeload && N >= 10 && !testDone) { testDone = true; q = { type: 'test', zone: 'Z5', main: 5, desc: '5-km-Test all-out – zeigt, ob deine Zielzeit passt' }; }
        else if (dl) q = deloadQ[pi % deloadQ.length];
        else q = LIB[ph][pi % LIB[ph].length];
        r = { type: q.type, zone: q.zone, km: tempoTotal(q.main), desc: `2 km Einlaufen, ${q.desc}, 2 km Auslaufen` };
      } else if (qual[1] === d && !dl && ph !== 'Tapering' && !beforeHard) {
        const q = second[pi % second.length];
        r = { type: q.type, zone: q.zone, km: tempoTotal(q.main), desc: `2 km Einlaufen, ${q.desc}, 2 km Auslaufen – kontrolliert, nicht auf Anschlag` };
      } else if (beforeHard) {
        r = { type: 'easy', zone: dl || ph === 'Tapering' ? 'Z1' : 'Z2', km: Math.max(5, easyKm - 2), desc: `locker + 6×20'' Steigerungen – morgen ${o.hardName || 'harte Belastung'}, deshalb bewusst leicht` };
      } else {
        r = { type: 'easy', zone: dl || ph === 'Tapering' ? 'Z1' : 'Z2', km: ph === 'Tapering' ? Math.max(5, round(easyKm * 0.75)) : easyKm, desc: `locker · ${pr(dl || ph === 'Tapering' ? 'Z1' : 'Z2')}` };
      }
      const t = zt(r.zone);
      entries.push({ date, kind: 'run', wk: w, ph: label, run: { act: 'laufen', type: r.type, km: r.km, zone: r.zone, ...(t.pace ? { pace: t.pace } : {}), ...(t.hr ? { hr: t.hr } : {}), desc: r.desc } });
    }
  }
  const rt = zt('RT');
  entries.push({ date: o.date, kind: 'run', wk: N, ph: `Woche ${N} · Rennwoche`, run: { act: 'laufen', type: 'race', km: +km.toFixed(2), zone: 'RT', pace: rt.pace, ...(rt.hr ? { hr: rt.hr } : {}), desc: `🏁 ${o.name || distLabel(km)} – ${distLabel(km)} ${RT} (${fmtDur(raceSec)})` } });

  const weekly = Array.from({ length: N }, (_, i) => entries.filter(e => e.wk === i + 1 && e.run.type !== 'race').reduce((a, e) => a + e.run.km, 0));
  const meta = {
    name: o.name || distLabel(km), date: o.date, km, targetSec: raceSec, predicted: !+o.targetSec, start, weeks: N,
    phases: [['Grundlage', 1, base], ['Aufbau', base + 1, base + build], ['Wettkampfspezifisch', base + build + 1, R], ['Tapering', R + 1, N]].filter(p => p[2] >= p[1]),
    peakLong: peak, weekly, days, longDay: o.longDay, qualDays: qual, hardDays: [...hard], hardName: o.hardName || '',
  };
  return { meta, entries };
}

// ---------- GPX / TCX ----------
const R_EARTH = 6371000;
function haversine(a, b) {
  const toR = x => x * Math.PI / 180;
  const dLat = toR(b.lat - a.lat), dLon = toR(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R_EARTH * Math.asin(Math.sqrt(h));
}
export function mapSport(s = '') {
  s = String(s).toLowerCase();
  if (/run|lauf|jog/.test(s)) return 'laufen';
  if (/bik|cycl|rad|ride/.test(s)) return 'radfahren';
  if (/swim|schwimm/.test(s)) return 'schwimmen';
  if (/hik|walk|wander|geh/.test(s)) return 'wandern';
  return null;
}

// Liest eine GPX- oder TCX-Datei und fasst sie zusammen
export function parseTrack(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Die Datei konnte nicht gelesen werden. Exportiere sie in Garmin Connect als GPX oder TCX.');
  const all = (el, n) => [...el.getElementsByTagNameNS('*', n)];
  const kid = (el, n) => el && [...el.children].find(c => c.localName === n);
  const val = el => { const v = el ? parseFloat(el.textContent) : NaN; return isFinite(v) ? v : null; };
  const root = doc.documentElement.localName;
  let pts = [], sport = '', title = '', lap = null;

  if (root === 'gpx') {
    const trk = all(doc, 'trk')[0];
    sport = kid(trk, 'type')?.textContent || '';
    title = kid(trk, 'name')?.textContent || '';
    for (const p of all(doc, 'trkpt')) {
      const ext = n => val(all(p, n)[0]);
      pts.push({ t: Date.parse(kid(p, 'time')?.textContent || ''), lat: +p.getAttribute('lat'), lon: +p.getAttribute('lon'), ele: val(kid(p, 'ele')), hr: ext('hr'), cad: ext('cad'), d: null });
    }
  } else if (root === 'TrainingCenterDatabase') {
    const act = all(doc, 'Activity')[0];
    if (!act) throw new Error('In der TCX-Datei ist keine Aktivität enthalten.');
    sport = act.getAttribute('Sport') || '';
    title = kid(act, 'Notes')?.textContent || '';
    lap = { sec: 0, m: 0, cal: 0, n: 0 };
    for (const l of all(act, 'Lap')) {
      lap.sec += val(kid(l, 'TotalTimeSeconds')) || 0; lap.m += val(kid(l, 'DistanceMeters')) || 0; lap.cal += val(kid(l, 'Calories')) || 0; lap.n++;
    }
    for (const p of all(act, 'Trackpoint')) {
      const pos = kid(p, 'Position');
      pts.push({
        t: Date.parse(kid(p, 'Time')?.textContent || ''),
        lat: pos ? val(kid(pos, 'LatitudeDegrees')) : null, lon: pos ? val(kid(pos, 'LongitudeDegrees')) : null,
        ele: val(kid(p, 'AltitudeMeters')), d: val(kid(p, 'DistanceMeters')),
        hr: val(kid(kid(p, 'HeartRateBpm'), 'Value')), cad: val(all(p, 'RunCadence')[0]) ?? val(kid(p, 'Cadence')),
      });
    }
  } else throw new Error('Das ist keine GPX- oder TCX-Datei.');

  pts = pts.filter(p => isFinite(p.t)).sort((a, b) => a.t - b.t);
  if (!pts.length && !(lap && lap.sec)) throw new Error('In der Datei sind keine Messpunkte enthalten.');
  const hasGps = pts.some(p => p.lat != null && p.lon != null && (p.lat || p.lon));

  // Strecke: Distanzwerte der Uhr (TCX), sonst aus den GPS-Punkten
  const useD = pts.some(p => p.d != null);
  let dist = 0, prev = null;
  for (const p of pts) {
    if (useD) { if (p.d != null) dist = Math.max(dist, p.d); }
    else if (p.lat != null && prev?.lat != null && (p.lat || p.lon)) dist += haversine(prev, p);
    p.cd = dist; if (p.lat != null) prev = p;
  }
  const t0 = pts[0]?.t ?? null;
  const elapsed = pts.length ? (pts[pts.length - 1].t - t0) / 1000 : lap.sec;
  // Bewegungszeit: Abschnitte mit mindestens 0,5 m/s, längere Lücken (Pause) zählen nicht
  let moving = 0;
  for (let i = 1; i < pts.length; i++) {
    const dt = (pts[i].t - pts[i - 1].t) / 1000, dd = pts[i].cd - pts[i - 1].cd;
    if (dt > 0 && dt <= 60 && (!dist || dd / dt >= 0.5)) moving += dt;
  }
  const sec = Math.round(lap?.sec || moving || elapsed);
  const meters = lap?.m || dist;

  // Höhenmeter mit 3-m-Schwelle gegen GPS-Rauschen
  let gain = 0, loss = 0, ref = null;
  for (const p of pts) {
    if (p.ele == null) continue;
    if (ref == null) { ref = p.ele; continue; }
    if (p.ele - ref >= 3) { gain += p.ele - ref; ref = p.ele; } else if (ref - p.ele >= 3) { loss += ref - p.ele; ref = p.ele; }
  }
  // Puls: zeitgewichteter Schnitt, Maximum und Verteilung in 5er-Schritten ab 60 bpm
  let hrSum = 0, hrT = 0, hrMax = 0, cadSum = 0, cadN = 0;
  const hist = new Array(32).fill(0);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], dt = i ? Math.min(30, (p.t - pts[i - 1].t) / 1000) : 0;
    if (p.hr > 30) { hrSum += p.hr * dt; hrT += dt; hrMax = Math.max(hrMax, p.hr); hist[clamp(Math.floor((p.hr - 60) / 5), 0, 31)] += dt; }
    if (p.cad > 0) { cadSum += p.cad; cadN++; }
  }
  while (hist.length && !hist[hist.length - 1]) hist.pop();

  // Kilometer-Splits: [Sekunden, Ø Puls, Höhenänderung, Meter (nur beim letzten Teilstück)]
  const splits = [];
  if (meters > 0 && pts.length > 1) {
    let mark = 1000, lastT = t0, lastI = 0;
    const timeAt = i => { const a = pts[i - 1], b = pts[i]; const f = (mark - a.cd) / ((b.cd - a.cd) || 1); return a.t + f * (b.t - a.t); };
    const seg = (i0, i1, tA, tB, m) => {
      let hs = 0, hn = 0; for (let j = i0; j <= i1; j++) if (pts[j].hr > 30) { hs += pts[j].hr; hn++; }
      const e0 = pts.slice(i0, i1 + 1).find(p => p.ele != null)?.ele, e1 = [...pts.slice(i0, i1 + 1)].reverse().find(p => p.ele != null)?.ele;
      const sp = [Math.round(Math.min((tB - tA) / 1000, sec)), hn ? Math.round(hs / hn) : 0, e0 != null && e1 != null ? Math.round(e1 - e0) : 0];
      if (m) sp.push(Math.round(m)); splits.push(sp);
    };
    for (let i = 1; i < pts.length; i++) {
      while (pts[i].cd >= mark) { const tm = timeAt(i); seg(lastI, i, lastT, tm); lastT = tm; lastI = i; mark += 1000; }
    }
    const rest = pts[pts.length - 1].cd - (mark - 1000);
    if (rest >= 100) seg(lastI, pts.length - 1, lastT, pts[pts.length - 1].t, rest);
    // Pausen herausrechnen: Splits auf die Bewegungszeit skalieren
    const tot = splits.reduce((a, s) => a + s[0], 0);
    if (tot > sec * 1.03) { const f = sec / tot; splits.forEach(s => { s[0] = Math.round(s[0] * f); }); }
  }

  // Verlauf in 60 Abschnitten (nach Strecke, ohne Strecke nach Zeit): Pace (s/km), Puls, Höhe
  const ser = { p: [], h: [], e: [] };
  if (pts.length > 10) {
    const N = 60, byD = meters > 0, total = byD ? pts[pts.length - 1].cd : elapsed;
    const pos = p => byD ? p.cd : (p.t - t0) / 1000;
    let j = 0;
    for (let b = 0; b < N; b++) {
      const lo = total * b / N, hi = total * (b + 1) / N, i0 = j;
      let hs = 0, hn = 0, es = 0, en = 0;
      while (j < pts.length && pos(pts[j]) <= hi) { const p = pts[j]; if (p.hr > 30) { hs += p.hr; hn++; } if (p.ele != null) { es += p.ele; en++; } j++; }
      const a = pts[Math.max(0, i0 - 1)], z = pts[Math.min(pts.length - 1, Math.max(i0, j - 1))];
      const dd = z.cd - a.cd, dt = (z.t - a.t) / 1000;
      ser.p.push(byD && dd > 5 && dt > 0 ? Math.round(dt / dd * 1000) : null);
      ser.h.push(hn ? Math.round(hs / hn) : null);
      ser.e.push(en ? Math.round(es / en) : null);
      if (lo > total) break;
    }
    if (ser.h.every(x => x == null)) delete ser.h;
    if (ser.e.every(x => x == null)) delete ser.e;
    if (ser.p.every(x => x == null)) delete ser.p;
  }

  // Strecke für die Karte: höchstens 160 Punkte, als kompakter Text (Polyline-Kodierung)
  let poly = '';
  if (hasGps) {
    const g = pts.filter(p => p.lat != null && (p.lat || p.lon));
    const step = Math.max(1, Math.ceil(g.length / 160));
    const pick = g.filter((_, i) => i % step === 0); if (pick[pick.length - 1] !== g[g.length - 1]) pick.push(g[g.length - 1]);
    poly = encodePoly(pick.map(p => [p.lat, p.lon]));
  }

  return {
    sport: mapSport(sport), sportRaw: sport, title: title.trim().slice(0, 80),
    start: t0 ? new Date(t0).toISOString() : null,
    sec, elapsed: Math.round(elapsed), km: +(meters / 1000).toFixed(3),
    gain: Math.round(gain), loss: Math.round(loss),
    hrAvg: hrT ? Math.round(hrSum / hrT) : null, hrMax: hrMax || null, hist: hrT ? hist.map(Math.round) : null,
    cal: lap?.cal ? Math.round(lap.cal) : null, cad: cadN ? Math.round(cadSum / cadN) : null,
    splits, ser, poly, laps: lap?.n || null,
  };
}

// Polyline-Kodierung (Genauigkeit 1e-5, ca. 1 m)
export function encodePoly(points) {
  let out = '', pl = 0, pn = 0;
  const enc = v => { v = v < 0 ? ~(v << 1) : v << 1; let s = ''; while (v >= 0x20) { s += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; } return s + String.fromCharCode(v + 63); };
  for (const [la, lo] of points) { const a = Math.round(la * 1e5), b = Math.round(lo * 1e5); out += enc(a - pl) + enc(b - pn); pl = a; pn = b; }
  return out;
}
export function decodePoly(str = '') {
  const pts = []; let i = 0, la = 0, lo = 0;
  const dec = () => { let r = 0, s = 0, b; do { b = str.charCodeAt(i++) - 63; r |= (b & 0x1f) << s; s += 5; } while (b >= 0x20 && i <= str.length); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < str.length) { la += dec(); lo += dec(); pts.push([la / 1e5, lo / 1e5]); }
  return pts;
}

// Sekunden je Pulszone aus der gespeicherten Verteilung
export function zoneSeconds(hist, bounds) {
  if (!hist || !bounds) return null;
  const z = [0, 0, 0, 0, 0];
  hist.forEach((s, i) => { const bpm = 60 + i * 5 + 2.5; let k = bounds.findIndex(b => bpm < b); if (k < 0) k = 4; z[k] += s; });
  return z;
}
