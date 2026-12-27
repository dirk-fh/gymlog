// Zyklus- und Ernährungstagebuch: Berechnungen, Auswertung und Export.
// Die Vorhersage lernt aus den eingetragenen Perioden: Sie nutzt die letzten
// (bis zu) 6 Zyklen, neuere zählen stärker. Ohne Daten gelten Standardwerte.
// Wichtig: Das ist eine Schätzung und keine Verhütungsmethode.

import { e1rm } from './coach.js';

export const FLOW = { leicht: 'Leicht', mittel: 'Mittel', stark: 'Stark' };
// Beschwerden rund um den Zyklus und Beschwerden nach dem Essen werden getrennt erfasst
export const CYCLE_COMPLAINTS = ['Schmierblutung', 'Krämpfe', 'Unterleibsschmerzen', 'Rückenschmerzen', 'Kopfschmerzen', 'Müdigkeit', 'Brustspannen',
  'Stimmungstief', 'Reizbarkeit', 'Hautunreinheiten', 'Heißhunger', 'Schlafprobleme', 'Wassereinlagerungen'];
export const MEAL_COMPLAINTS = ['Blähungen', 'Bauchschmerzen', 'Völlegefühl', 'Übelkeit', 'Sodbrennen', 'Aufstoßen',
  'Durchfall', 'Verstopfung', 'Müdigkeit', 'Kopfschmerzen', 'Hautreaktion'];
export const MEALS = [
  { k: 'breakfast', label: 'Morgens', name: 'Frühstück', hint: 'z. B. Haferflocken mit Beeren, Kaffee' },
  { k: 'lunch', label: 'Mittags', name: 'Mittagessen', hint: 'z. B. Salat mit Hähnchen' },
  { k: 'dinner', label: 'Abends', name: 'Abendessen', hint: 'z. B. Nudeln mit Tomatensoße' },
];

// Einheitliche Sicht auf einen Tageseintrag (ältere Einträge mit tags/complaints werden dem Zyklus zugeordnet)
export function normDay(e = {}) {
  return {
    period: e.period || null,
    cycleTags: e.cycleTags || e.tags || [],
    cycleNote: e.cycleNote || e.complaints || '',
    meals: Object.fromEntries(MEALS.map(m => [m.k, { text: e[m.k] || '', tags: e[m.k + 'Tags'] || [], note: e[m.k + 'Note'] || '' }])),
    // Beschwerden nach dem Essen: unabhängig von den Mahlzeiten, mit Zeitstempel (at = ISO-Zeit)
    symptoms: [...(e.symptoms || [])].sort((a, b) => (a.at < b.at ? -1 : 1)),
  };
}
export const hasEntry = e => { const d = normDay(e); return !!(d.cycleTags.length || d.cycleNote || d.symptoms.length || MEALS.some(m => d.meals[m.k].text || d.meals[m.k].tags.length || d.meals[m.k].note)); };

// Welcher Mahlzeit eine Beschwerde vermutlich folgt: der letzten Mahlzeit vor dem Zeitpunkt.
// Mahlzeiten haben keine Uhrzeit, daher grobe Zeitfenster: vor 7 Uhr → Abendessen vom Vortag,
// 7–12 Uhr → Frühstück, 12–17 Uhr → Mittagessen, ab 17 Uhr → Abendessen. Ist die Mahlzeit leer, zählt die davor.
const fmtHM = iso => { const d = new Date(iso); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const symptomTime = fmtHM;
export function symptomMeal(diary, k, iso) {
  const h = new Date(iso).getHours() + new Date(iso).getMinutes() / 60;
  let day = k, i = h < 7 ? -1 : h < 12 ? 0 : h < 17 ? 1 : 2;
  if (i < 0) { day = addDays(k, -1); i = 2; }
  for (let step = 0; step < 2; step++) {
    const m = MEALS[i];
    if (String(diary[day]?.[m.k] || '').trim()) return { key: day, meal: m.k, name: m.name, text: diary[day][m.k] };
    i--; if (i < 0) { day = addDays(day, -1); i = 2; }
  }
  return null;
}
// Zuordnung aller Beschwerden zu Mahlzeiten: "Tag|Mahlzeit" → Liste von { tags, at }
export function symptomsByMeal(diary) {
  const out = {};
  for (const [k, e] of Object.entries(diary)) for (const s of e.symptoms || []) {
    const ml = symptomMeal(diary, k, s.at); if (!ml) continue;
    (out[`${ml.key}|${ml.meal}`] ||= []).push(s);
  }
  return out;
}
const symptomTxt = s => [`${fmtHM(s.at)} ${(s.tags || []).join(', ')}`.trim(), s.note].filter(Boolean).join(' – ');
export const PHASES = ['Menstruation', 'Follikelphase', 'Fruchtbare Tage', 'Lutealphase'];
const DEFAULT_CYCLE = 28, DEFAULT_PERIOD = 5, LUTEAL = 14;

// ---------- Datum ----------
const pad = n => String(n).padStart(2, '0');
export const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
export const diffDays = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);
export const todayKey = () => keyOf(new Date());

// ---------- Zyklus ----------
export function cycleInfo(diary, today = todayKey()) {
  const days = Object.keys(diary).filter(k => diary[k].period).sort();
  const periods = [];
  for (const k of days) {
    const last = periods[periods.length - 1];
    if (last && diffDays(last.end, k) <= 2) { last.end = k; last.days.push(k); }
    else periods.push({ start: k, end: k, days: [k] });
  }
  periods.forEach(p => p.len = diffDays(p.start, p.end) + 1);
  const cycles = periods.slice(0, -1).map((p, i) => ({ start: p.start, length: diffDays(p.start, periods[i + 1].start), periodLen: p.len }));
  const valid = cycles.filter(c => c.length >= 18 && c.length <= 45).slice(-6);
  const wsum = valid.reduce((a, _, i) => a + i + 1, 0);
  const avgLen = valid.length ? Math.round(valid.reduce((a, c, i) => a + c.length * (i + 1), 0) / wsum) : DEFAULT_CYCLE;
  const mean = valid.length ? valid.reduce((a, c) => a + c.length, 0) / valid.length : avgLen;
  const sd = valid.length >= 2 ? Math.sqrt(valid.reduce((a, c) => a + (c.length - mean) ** 2, 0) / (valid.length - 1)) : null;
  // Periodendauer: abgeschlossene Perioden (die letzte zählt erst, wenn sie vorbei ist)
  const donePeriods = periods.filter(p => diffDays(p.end, today) > 1).slice(-6);
  const avgPeriod = donePeriods.length ? Math.round(donePeriods.reduce((a, p) => a + p.len, 0) / donePeriods.length) : DEFAULT_PERIOD;
  const range = sd === null ? (valid.length ? 3 : 4) : Math.max(1, Math.min(7, Math.round(sd)));

  const lastStart = periods.length ? periods[periods.length - 1].start : null;
  const info = { periods, cycles, used: valid.length, avgLen, avgPeriod, sd, range, lastStart, hasData: !!lastStart };
  if (!lastStart) return info;

  // Vorhersage der nächsten 3 Zyklen
  let next = addDays(lastStart, avgLen);
  const late = diffDays(next, today) > 0 ? diffDays(next, today) : 0;
  if (late) next = addDays(today, 1); // überfällig: frühestens morgen
  info.late = late;
  info.cycleDay = diffDays(lastStart, today) + 1;
  info.predicted = [0, 1, 2].map(i => {
    const start = addDays(next, i * avgLen);
    return { start, end: addDays(start, avgPeriod - 1) };
  });
  info.nextStart = info.predicted[0].start;
  info.daysUntil = diffDays(today, info.nextStart);
  // Eisprung ≈ 14 Tage vor der nächsten Periode; fruchtbar 5 Tage davor bis 1 Tag danach
  const window = start => { const ov = addDays(start, -LUTEAL); return { ovulation: ov, from: addDays(ov, -5), to: addDays(ov, 1) }; };
  info.fertile = [window(info.nextStart), ...info.predicted.slice(1).map(p => window(p.start))];
  // Bereits vergangenes Fenster im laufenden Zyklus ignorieren, wenn es vorbei ist
  info.currentFertile = info.fertile.find(f => diffDays(today, f.to) >= 0);
  return info;
}

// Status eines Tages für Kalender, Auswertung und Export
export function dayStatus(info, diary, k) {
  const entry = diary[k] || {};
  const st = { key: k, flow: entry.period || null, entry };
  if (!info.hasData) return st;
  // Zyklusbeginn, zu dem der Tag gehört (tatsächlich oder vorhergesagt)
  const starts = [...info.periods.map(p => ({ start: p.start, actual: true })), ...info.predicted.map(p => ({ start: p.start, actual: false }))];
  let cur = null, nxt = null;
  for (let i = 0; i < starts.length; i++) if (diffDays(starts[i].start, k) >= 0) { cur = starts[i]; nxt = starts[i + 1] || null; }
  if (!cur) return st;
  st.cycleDay = diffDays(cur.start, k) + 1;
  const len = nxt ? diffDays(cur.start, nxt.start) : info.avgLen;
  const ov = len - LUTEAL + 1; // Zyklustag des Eisprungs
  const future = diffDays(todayKey(), k) > 0;
  if (!st.flow && !cur.actual && st.cycleDay <= info.avgPeriod) st.predictedPeriod = true;
  if (!st.flow && future && info.predicted.some(p => diffDays(p.start, k) >= 0 && diffDays(k, p.end) >= 0)) st.predictedPeriod = true;
  if (st.cycleDay >= ov - 5 && st.cycleDay <= ov + 1) st.fertile = true;
  if (st.cycleDay === ov) st.ovulation = true;
  const inPeriod = st.flow || (cur.actual && info.periods.find(p => p.start === cur.start && diffDays(k, p.end) >= 0));
  st.phase = inPeriod || st.predictedPeriod ? 'Menstruation' : st.fertile ? 'Fruchtbare Tage' : st.cycleDay < ov ? 'Follikelphase' : 'Lutealphase';
  st.estimated = !cur.actual || !nxt?.actual;
  return st;
}

// ---------- Auswertung ----------
const STOP = new Set('mit und oder ein eine einen einem einer dem den der die das des zum zur vom von auf aus bei etwas viel wenig nichts kein keine keinen bisschen mal auch dazu noch sehr tasse glas stück stueck scheibe scheiben portion halbe halber halbes klein kleine kleiner groß große großer gross grosse paar dann danach vorher nur ohne für fuer als wie war hatte habe gegessen getrunken morgens mittags abends heute'.split(' '));
export const foodWords = t => [...new Set(String(t || '').toLowerCase().replace(/[^a-zäöüß\s-]/g, ' ').split(/[\s,-]+/).filter(w => w.length >= 3 && !STOP.has(w)))];

export function analyze(diary, info) {
  const keys = Object.keys(diary).sort();
  const cycleCount = {}, mealCount = {};
  const byPhase = {}; // Beschwerde -> Phase -> Tage
  const phaseDays = Object.fromEntries(PHASES.map(p => [p, 0]));
  const meals = []; // jede Mahlzeit einzeln: { key, meal, words, tags }
  const perMeal = Object.fromEntries(MEALS.map(m => [m.k, {}]));
  const att = symptomsByMeal(diary);
  for (const k of keys) {
    const d = normDay(diary[k]);
    const st = dayStatus(info, diary, k);
    if (st.phase) phaseDays[st.phase]++;
    const dayTags = new Set(d.cycleTags);
    d.cycleTags.forEach(t => cycleCount[t] = (cycleCount[t] || 0) + 1);
    // Beschwerden mit Zeitstempel zählen am Tag, an dem sie auftraten
    for (const s of d.symptoms) for (const t of s.tags || []) { mealCount[t] = (mealCount[t] || 0) + 1; dayTags.add(t); }
    for (const m of MEALS) {
      const x = d.meals[m.k];
      // ältere Einträge: Beschwerden direkt bei der Mahlzeit
      x.tags.forEach(t => { mealCount[t] = (mealCount[t] || 0) + 1; perMeal[m.k][t] = (perMeal[m.k][t] || 0) + 1; dayTags.add(t); });
      const later = (att[`${k}|${m.k}`] || []).flatMap(s => s.tags || []);
      later.forEach(t => { perMeal[m.k][t] = (perMeal[m.k][t] || 0) + 1; });
      if (x.text) meals.push({ key: k, meal: m.k, words: foodWords(x.text), tags: [...new Set([...x.tags, ...later])] });
    }
    for (const t of dayTags) {
      byPhase[t] ||= Object.fromEntries(PHASES.map(p => [p, 0]));
      if (st.phase) byPhase[t][st.phase]++;
    }
  }
  const tagDays = Object.fromEntries(Object.entries(byPhase).map(([t, ph]) => [t, Object.values(ph).reduce((a, b) => a + b, 0)]));
  // Lebensmittel: Wie oft folgte nach einer Mahlzeit mit diesem Lebensmittel eine bestimmte Beschwerde –
  // verglichen mit allen Mahlzeiten (Grundrate). Nur Beschwerden, die direkt bei dieser Mahlzeit eingetragen wurden.
  const foods = [];
  const wordMeals = {};
  for (const ml of meals) for (const w of ml.words) (wordMeals[w] ||= []).push(ml);
  if (meals.length >= 7) {
    for (const t of Object.keys(mealCount)) {
      const withT = meals.filter(ml => ml.tags.includes(t)).length;
      if (withT < 2) continue;
      const base = withT / meals.length;
      const hits = Object.entries(wordMeals)
        .filter(([, list]) => list.length >= 3)
        .map(([w, list]) => { const c = list.filter(ml => ml.tags.includes(t)).length; return { w, c, n: list.length, rate: c / list.length }; })
        .filter(x => x.c >= 2 && x.rate >= 0.4 && x.rate >= base * 1.5)
        .sort((a, b) => b.rate - a.rate || b.c - a.c).slice(0, 4);
      if (hits.length) foods.push({ complaint: t, meals: withT, base, hits });
    }
    foods.sort((a, b) => b.meals - a.meals);
  }
  return { cycleCount, mealCount, perMeal, byPhase, tagDays, phaseDays, foods, mealsTotal: meals.length, days: keys.length };
}

// ---------- Export ----------
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const deDate = k => { const d = parseKey(k); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
const joinC = (tags, note) => [tags.join(', '), note].filter(Boolean).join(' – ');
const phaseLabel = st => st.phase ? st.phase + (st.estimated && st.phase !== 'Menstruation' ? ' (geschätzt)' : '') : '';

export function exportRows(diary, info, from, to) {
  const rows = [];
  for (let k = from; diffDays(k, to) >= 0; k = addDays(k, 1)) {
    const st = dayStatus(info, diary, k); const d = normDay(diary[k]);
    const row = { Datum: deDate(k), Tag: WD[parseKey(k).getDay()], Zyklustag: st.cycleDay ?? '', Phase: phaseLabel(st),
      Periode: d.period ? FLOW[d.period] : '', 'Zyklus-Beschwerden': joinC(d.cycleTags, d.cycleNote) };
    for (const m of MEALS) row[m.name] = d.meals[m.k].text;
    row['Beschwerden nach dem Essen'] = [
      ...MEALS.filter(m => d.meals[m.k].tags.length || d.meals[m.k].note).map(m => `${m.name}: ${joinC(d.meals[m.k].tags, d.meals[m.k].note)}`),
      ...d.symptoms.map(symptomTxt)].join('; ');
    rows.push(row);
  }
  return rows;
}

// Eine Zeile pro Mahlzeit – ideal für Filter/Pivot: "Welche Beschwerden nach welchem Essen?"
export function mealRows(diary, info, from, to) {
  const rows = []; const att = symptomsByMeal(diary);
  for (let k = from; diffDays(k, to) >= 0; k = addDays(k, 1)) {
    if (!diary[k]) continue;
    const st = dayStatus(info, diary, k); const d = normDay(diary[k]);
    for (const m of MEALS) {
      const x = d.meals[m.k]; const later = att[`${k}|${m.k}`] || [];
      if (!x.text && !x.tags.length && !x.note && !later.length) continue;
      const tags = [...new Set([...x.tags, ...later.flatMap(s => s.tags || [])])];
      rows.push({ Datum: deDate(k), Mahlzeit: m.name, Essen: x.text, Beschwerden: tags.join(', '), 'Beschwerden um': later.map(s => fmtHM(s.at)).join(', '),
        Notiz: [x.note, ...later.map(s => s.note)].filter(Boolean).join(' – '), Zyklustag: st.cycleDay ?? '', Phase: phaseLabel(st) });
    }
  }
  return rows;
}

// Eine Zeile pro eingetragener Beschwerde, mit Uhrzeit und vermuteter Mahlzeit davor
export function symptomRows(diary, info, from, to) {
  const rows = [];
  for (let k = from; diffDays(k, to) >= 0; k = addDays(k, 1)) {
    const d = normDay(diary[k]); if (!d.symptoms.length) continue;
    const st = dayStatus(info, diary, k);
    for (const s of d.symptoms) {
      const ml = symptomMeal(diary, k, s.at);
      rows.push({ Datum: deDate(k), Uhrzeit: fmtHM(s.at), Beschwerden: (s.tags || []).join(', '), Notiz: s.note || '',
        'Vermutlich nach': ml ? `${ml.name}${ml.key !== k ? ' (Vortag)' : ''}: ${ml.text}` : '', Zyklustag: st.cycleDay ?? '', Phase: phaseLabel(st) });
    }
  }
  return rows;
}

export function rangeOf(diary, months) {
  const keys = Object.keys(diary).sort();
  const to = todayKey();
  if (!keys.length) return { from: to, to };
  let from = keys[0];
  if (months) { const d = new Date(); d.setMonth(d.getMonth() - months); d.setDate(d.getDate() + 1); const m = keyOf(d); if (m > from) from = m; }
  return { from, to: keys[keys.length - 1] > to ? keys[keys.length - 1] : to };
}

const inRange = (diary, from, to) => Object.fromEntries(Object.entries(diary).filter(([k]) => k >= from && k <= to));

export async function buildXlsx({ diary, info, from, to }) {
  const XLSX = await import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/+esm');
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportRows(diary, info, from, to));
  ws['!cols'] = [10, 4, 9, 22, 8, 30, 30, 30, 30, 45].map(w => ({ wch: w }));
  ws['!autofilter'] = { ref: ws['!ref'] };
  XLSX.utils.book_append_sheet(wb, ws, 'Tagebuch');
  const mr = mealRows(diary, info, from, to);
  const wsM = XLSX.utils.json_to_sheet(mr.length ? mr : [{ Hinweis: 'Noch keine Mahlzeiten eingetragen' }]);
  wsM['!cols'] = [10, 13, 40, 30, 14, 30, 9, 22].map(w => ({ wch: w }));
  if (mr.length) wsM['!autofilter'] = { ref: wsM['!ref'] };
  XLSX.utils.book_append_sheet(wb, wsM, 'Mahlzeiten');
  const sr = symptomRows(diary, info, from, to);
  const wsS = XLSX.utils.json_to_sheet(sr.length ? sr : [{ Hinweis: 'Noch keine Beschwerden mit Uhrzeit eingetragen' }]);
  wsS['!cols'] = [10, 8, 30, 30, 40, 9, 22].map(w => ({ wch: w }));
  if (sr.length) wsS['!autofilter'] = { ref: wsS['!ref'] };
  XLSX.utils.book_append_sheet(wb, wsS, 'Beschwerden');
  const cyc = info.cycles.map(c => ({ Beginn: deDate(c.start), 'Zykluslänge (Tage)': c.length, 'Periodendauer (Tage)': c.periodLen }));
  if (info.lastStart) cyc.push({ Beginn: deDate(info.lastStart), 'Zykluslänge (Tage)': 'läuft', 'Periodendauer (Tage)': info.periods[info.periods.length - 1].len });
  const ws2 = XLSX.utils.json_to_sheet(cyc.length ? cyc : [{ Hinweis: 'Noch keine Periode eingetragen' }]);
  ws2['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'Zyklen');
  const a = analyze(inRange(diary, from, to), info);
  const aoa = [['Beschwerden nach Zyklusphase (Tage)'], ['Beschwerde', 'Tage gesamt', ...PHASES]];
  for (const [t, n] of Object.entries(a.tagDays).sort((x, y) => y[1] - x[1])) aoa.push([t, n, ...PHASES.map(p => a.byPhase[t][p])]);
  aoa.push(['Tage je Phase', '', ...PHASES.map(p => a.phaseDays[p])]);
  aoa.push([], ['Beschwerden nach Mahlzeit (Anzahl)'], ['Beschwerde', ...MEALS.map(m => m.name)]);
  for (const t of Object.keys(a.mealCount).sort((x, y) => a.mealCount[y] - a.mealCount[x])) aoa.push([t, ...MEALS.map(m => a.perMeal[m.k][t] || 0)]);
  aoa.push([], ['Auffällige Lebensmittel (Beschwerde direkt nach der Mahlzeit)'], ['Beschwerde', 'Lebensmittel', 'Mahlzeiten mit Beschwerde', 'Quote', 'Quote über alle Mahlzeiten']);
  if (a.foods.length) for (const f of a.foods) for (const h of f.hits) aoa.push([f.complaint, h.w, `${h.c} von ${h.n}`, `${Math.round(h.rate * 100)} %`, `${Math.round(f.base * 100)} %`]);
  else aoa.push(['(noch keine Auffälligkeiten – ab ca. 7 Mahlzeiten mit Einträgen)']);
  aoa.push([], ['Zyklus', `Ø ${info.avgLen} Tage, Periode Ø ${info.avgPeriod} Tage, Grundlage: ${info.used} Zyklen`]);
  if (info.nextStart) aoa.push(['Nächste Periode (geschätzt)', deDate(info.nextStart)]);
  aoa.push(['Hinweis', 'Schätzungen auf Basis der Einträge – keine Verhütungsmethode, kein ärztlicher Befund.']);
  const ws3 = XLSX.utils.aoa_to_sheet(aoa);
  ws3['!cols'] = [{ wch: 26 }, { wch: 18 }, ...PHASES.map(() => ({ wch: 22 }))];
  XLSX.utils.book_append_sheet(wb, ws3, 'Auswertung');
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export async function buildPdf({ diary, info, from, to, name }) {
  const { jsPDF } = await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm');
  const at = await import('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/+esm');
  const autoTable = [at.default, at.default?.default, at.autoTable].find(f => typeof f === 'function');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const ink = [40, 36, 30], sand = [201, 174, 134], rose = [190, 98, 76];
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(...ink);
  doc.text('Zyklus- & Ernährungstagebuch', 14, 16);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(110);
  doc.text(`${name} · ${deDate(from)} – ${deDate(to)} · erstellt am ${deDate(todayKey())}`, 14, 22);
  const summary = [
    ['Ø Zykluslänge', `${info.avgLen} Tage${info.used ? ` (aus ${info.used} Zyklen)` : ' (Standardwert)'}`],
    ['Ø Periodendauer', `${info.avgPeriod} Tage`],
    ['Nächste Periode (geschätzt)', info.nextStart ? `${deDate(info.nextStart)} (± ${info.range} Tage)` : '–'],
    ['Fruchtbare Tage (geschätzt)', info.currentFertile ? `${deDate(info.currentFertile.from)} – ${deDate(info.currentFertile.to)}` : '–'],
  ];
  autoTable(doc, { startY: 27, body: summary, theme: 'plain', styles: { fontSize: 9, cellPadding: 1 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 55 } }, margin: { left: 14 } });

  // Tabelle: pro Tag Zyklus-Spalte und je Mahlzeit Essen + darunter die Beschwerden
  const body = []; const att = symptomsByMeal(diary);
  for (let k = from; diffDays(k, to) >= 0; k = addDays(k, 1)) {
    if (!diary[k]) continue;
    const st = dayStatus(info, diary, k); const d = normDay(diary[k]);
    // Beschwerden ohne passende Mahlzeit (z. B. nichts eingetragen) erscheinen in der Spalte „Zyklus / Sonstiges“
    const loose = d.symptoms.filter(s => !symptomMeal(diary, k, s.at));
    const cyc = [d.period ? `Periode: ${FLOW[d.period]}` : '', joinC(d.cycleTags, d.cycleNote), ...loose.map(s => `» ${symptomTxt(s)}`)].filter(Boolean).join('\n');
    body.push([`${WD[parseKey(k).getDay()]} ${deDate(k)}`, st.cycleDay ?? '', phaseLabel(st), cyc,
      ...MEALS.map(m => ({ text: d.meals[m.k].text, comp: [joinC(d.meals[m.k].tags, d.meals[m.k].note), ...(att[`${k}|${m.k}`] || []).map(symptomTxt)].filter(Boolean).join('; ') }))]);
  }
  const mealCell = v => v.comp ? `${v.text || '–'}\n» ${v.comp}` : v.text;
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 5,
    head: [['Datum', 'ZT', 'Phase', 'Zyklus / Sonstiges', 'Frühstück', 'Mittagessen', 'Abendessen']],
    body: body.map(r => [...r.slice(0, 4), ...r.slice(4).map(mealCell)]),
    styles: { fontSize: 7.5, cellPadding: 1.5, overflow: 'linebreak', valign: 'top', textColor: ink },
    headStyles: { fillColor: ink, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [247, 244, 239] },
    columnStyles: { 0: { cellWidth: 22 }, 1: { cellWidth: 9, halign: 'center' }, 2: { cellWidth: 26 }, 3: { cellWidth: 42 } },
    didParseCell: d => { if (d.section === 'body' && d.column.index === 3 && String(d.cell.raw).startsWith('Periode')) d.cell.styles.textColor = rose; },
    margin: { left: 14, right: 14 },
  });
  doc.setFontSize(7.5); doc.setTextColor(120);
  doc.text('» = Beschwerden nach dieser Mahlzeit (mit Uhrzeit, wann sie eingetragen wurden)', 14, Math.min(doc.lastAutoTable.finalY + 4, 198));

  const a = analyze(inRange(diary, from, to), info);
  if (Object.keys(a.tagDays).length) {
    doc.addPage();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(...ink); doc.text('Auswertung: Beschwerden nach Zyklusphase', 14, 16);
    autoTable(doc, {
      startY: 21,
      head: [['Beschwerde', 'Tage', ...PHASES]],
      body: Object.entries(a.tagDays).sort((x, y) => y[1] - x[1]).map(([t, n]) => [t, n, ...PHASES.map(p => a.byPhase[t][p] ? `${a.byPhase[t][p]} (${Math.round(a.byPhase[t][p] / n * 100)} %)` : '–')]),
      foot: [['Tage je Phase', a.days, ...PHASES.map(p => a.phaseDays[p])]],
      styles: { fontSize: 9, textColor: ink }, headStyles: { fillColor: ink }, footStyles: { fillColor: [235, 228, 216], textColor: ink },
      margin: { left: 14, right: 14 },
    });
    if (Object.keys(a.mealCount).length) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('Beschwerden nach Mahlzeit', 14, doc.lastAutoTable.finalY + 10);
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 13,
        head: [['Beschwerde', ...MEALS.map(m => m.name)]],
        body: Object.keys(a.mealCount).sort((x, y) => a.mealCount[y] - a.mealCount[x]).map(t => [t, ...MEALS.map(m => a.perMeal[m.k][t] || '–')]),
        styles: { fontSize: 9, textColor: ink }, headStyles: { fillColor: sand, textColor: ink }, margin: { left: 14, right: 14 },
      });
    }
    if (a.foods.length) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('Auffällige Lebensmittel', 14, doc.lastAutoTable.finalY + 10);
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 13,
        head: [['Beschwerde', 'Lebensmittel', 'Beschwerde danach', 'Quote', 'Quote alle Mahlzeiten']],
        body: a.foods.flatMap(f => f.hits.map(h => [f.complaint, h.w, `${h.c} von ${h.n} Mahlzeiten`, `${Math.round(h.rate * 100)} %`, `${Math.round(f.base * 100)} %`])),
        styles: { fontSize: 9, textColor: ink }, headStyles: { fillColor: sand, textColor: ink }, margin: { left: 14, right: 14 },
      });
    }
  }
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i); doc.setFontSize(7.5); doc.setTextColor(140);
    doc.text('Schätzungen auf Basis der eigenen Einträge – keine Verhütungsmethode und kein ärztlicher Befund.', 14, 203);
    doc.text(`Seite ${i} von ${pages}`, 283, 203, { align: 'right' });
  }
  return doc.output('blob');
}
// ---------- Arzt-Bericht: kompakte Zusammenfassung für den Termin (A4 hoch) ----------
export async function buildDoctorPdf({ diary, info, from, to, name }) {
  const { jsPDF } = await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm');
  const at = await import('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/+esm');
  const autoTable = [at.default, at.default?.default, at.autoTable].find(f => typeof f === 'function');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const ink = [40, 36, 30], sand = [201, 174, 134], W = 210;
  const L = 16, R = W - 16;
  const head = (t, y) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.setTextColor(...ink); doc.text(t, L, y); return y + 2.5; };
  const next = (gap = 9) => doc.lastAutoTable.finalY + gap;
  const plain = { theme: 'plain', styles: { fontSize: 9, cellPadding: 1.1, textColor: ink }, margin: { left: L, right: 16 } };
  const grid = { styles: { fontSize: 8.5, cellPadding: 1.6, textColor: ink }, headStyles: { fillColor: sand, textColor: ink, fontStyle: 'bold' }, alternateRowStyles: { fillColor: [247, 244, 239] }, margin: { left: L, right: 16 } };

  doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.setTextColor(...ink);
  doc.text('Zyklusbericht', L, 18);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(110);
  doc.text(`${name} · Zeitraum ${deDate(from)} – ${deDate(to)} · erstellt am ${deDate(todayKey())}`, L, 24);

  // Zyklen im Zeitraum (abgeschlossene)
  const cyc = info.cycles.filter(c => c.start >= from && c.start <= to);
  const lens = cyc.map(c => c.length);
  const per = info.periods.filter(p => p.start >= from && p.start <= to && diffDays(p.end, todayKey()) > 1);
  const plens = per.map(p => p.len);
  const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null;
  const num = v => String(v).replace('.', ',');
  const flowDays = { leicht: 0, mittel: 0, stark: 0 };
  Object.entries(diary).forEach(([k, d]) => { if (k >= from && k <= to && d.period) flowDays[d.period]++; });
  const st = dayStatus(info, diary, todayKey());

  let y = head('Überblick', 33);
  autoTable(doc, { ...plain, startY: y, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 62 } }, body: [
    ['Erfasste Zyklen', lens.length ? `${lens.length}` : 'noch kein vollständiger Zyklus'],
    ['Zykluslänge', lens.length ? `Ø ${num(avg(lens))} Tage · kürzester ${Math.min(...lens)}, längster ${Math.max(...lens)} Tage` : '–'],
    ['Schwankung der Zykluslänge', lens.length >= 2 ? (s => `${s} ${s === 1 ? 'Tag' : 'Tage'} (längster minus kürzester Zyklus)`)(Math.max(...lens) - Math.min(...lens)) : '–'],
    ['Periodendauer', plens.length ? `Ø ${num(avg(plens))} Tage · ${Math.min(...plens)} bis ${Math.max(...plens)} Tage` : '–'],
    ['Blutungsstärke (Tage)', Object.values(flowDays).some(Boolean) ? Object.entries(flowDays).map(([k, n]) => `${FLOW[k]} ${n}`).join(' · ') : '–'],
    ['Letzte Periode begann', info.lastStart ? `${deDate(info.lastStart)}${st.cycleDay ? ` · heute Zyklustag ${st.cycleDay}` : ''}` : '–'],
    ['Nächste Periode (geschätzt)', info.nextStart ? `${deDate(info.nextStart)} (± ${info.range} Tage)${info.late ? ` · aktuell ${info.late} Tage über dem Durchschnitt` : ''}` : '–'],
  ] });

  if (cyc.length || info.lastStart) {
    y = head('Zyklen im Einzelnen', next());
    const rows = cyc.slice(-12).map(c => {
      const p = info.periods.find(x => x.start === c.start);
      const maxFlow = p ? ['stark', 'mittel', 'leicht'].find(f => p.days.some(k => diary[k]?.period === f)) : null;
      const tags = {};
      for (let k = c.start; diffDays(k, addDays(c.start, c.length - 1)) >= 0; k = addDays(k, 1)) normDay(diary[k]).cycleTags.forEach(t => tags[t] = (tags[t] || 0) + 1);
      const top = Object.entries(tags).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t, n]) => `${t} (${n} T.)`).join(', ');
      return [deDate(c.start), `${c.length}`, `${c.periodLen}`, maxFlow ? FLOW[maxFlow] : '–', top || '–'];
    });
    if (info.lastStart && info.lastStart <= to) { const p = info.periods[info.periods.length - 1]; rows.push([deDate(info.lastStart), 'läuft', `${p.len}`, '', '']); }
    autoTable(doc, { ...grid, startY: y, head: [['Beginn', 'Länge (Tage)', 'Periode (Tage)', 'Stärkster Tag', 'Häufigste Beschwerden im Zyklus']], body: rows,
      columnStyles: { 0: { cellWidth: 24 }, 1: { cellWidth: 22, halign: 'center' }, 2: { cellWidth: 24, halign: 'center' }, 3: { cellWidth: 24 } } });
  }

  const a = analyze(inRange(diary, from, to), info);
  const cycTags = Object.entries(a.cycleCount).sort((x, z) => z[1] - x[1]).slice(0, 8);
  if (cycTags.length) {
    y = head('Häufigste Beschwerden', next());
    autoTable(doc, { ...grid, startY: y, head: [['Beschwerde', 'Tage', 'Meist in der Phase']], columnStyles: { 1: { cellWidth: 18, halign: 'center' } },
      body: cycTags.map(([t, n]) => {
        const ph = a.byPhase[t] || {}; const tot = Object.values(ph).reduce((s, v) => s + v, 0);
        const top = PHASES.filter(p => ph[p]).sort((p, q) => ph[q] - ph[p])[0];
        return [t, `${n}`, top ? `${top} (${Math.round(ph[top] / tot * 100)} %)` : '–'];
      }) });
  }

  if (a.foods.length) {
    y = head('Mögliche Auslöser beim Essen', next());
    autoTable(doc, { ...grid, startY: y, head: [['Beschwerde', 'Lebensmittel', 'Danach Beschwerden']],
      body: a.foods.flatMap(f => f.hits.slice(0, 2).map(h => [f.complaint, h.w, `${h.c} von ${h.n} Mahlzeiten (sonst ${Math.round(f.base * 100)} %)`])) });
  }

  // Platz für eigene Notizen
  y = next(10);
  if (y > 250) { doc.addPage(); y = 20; }
  head('Fragen und Notizen für den Termin', y);
  doc.setDrawColor(215, 208, 196);
  for (let ly = y + 9; ly < Math.min(y + 48, 280); ly += 8) doc.line(L, ly, R, ly);

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(140);
    doc.text('Eigene Aufzeichnungen aus der App Obelix. Schätzungen – keine Verhütungsmethode und kein ärztlicher Befund.', L, 290);
    if (pages > 1) doc.text(`Seite ${i} von ${pages}`, R, 290, { align: 'right' });
  }
  return doc.output('blob');
}

const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

// ---------- Schnelleingabe ----------
// Häufig eingetragene Gerichte (gleiche Mahlzeit zählt doppelt), gefiltert nach dem zuletzt getippten Teil
export function mealSuggestions(diary, slot, query = '', excludeKey = '') {
  const cnt = {};
  for (const [k, e] of Object.entries(diary)) {
    if (k === excludeKey) continue;
    for (const m of MEALS) {
      const t = String(e[m.k] || '').trim(); if (!t) continue;
      const key = t.toLowerCase();
      cnt[key] ||= { t, n: 0, last: '' };
      cnt[key].n += m.k === slot ? 2 : 1;
      if (k > cnt[key].last) cnt[key].last = k;
    }
  }
  const all = query.trim().toLowerCase();
  const q = query.split(',').pop().trim().toLowerCase();
  return Object.values(cnt)
    .filter(x => x.t.toLowerCase() !== all && x.t.toLowerCase() !== q && (!q || x.t.toLowerCase().includes(q)))
    .sort((a, b) => b.n - a.n || b.last.localeCompare(a.last)).slice(0, 4).map(x => x.t);
}

// ---------- Training im Verhältnis zur eigenen Form ----------
// Für jede Übung wird die beste Leistung (geschätztes Maximum) einer Einheit mit dem Schnitt der
// Einheiten dieser Übung in ±4 Wochen verglichen. So stört der normale Fortschritt den Vergleich kaum.
export function sessionStrength(sessions) {
  const byEx = {};
  for (const s of sessions) for (const e of s.entries) {
    const sets = e.sets.filter(x => x.done && !x.warm && x.w > 0 && x.r > 0);
    if (!sets.length || e.light) continue;
    (byEx[e.exId] ||= []).push({ t: new Date(s.date).getTime(), b: Math.max(...sets.map(x => e1rm(x.w, x.r))), sid: s.id });
  }
  const rel = {};
  for (const list of Object.values(byEx)) for (const x of list) {
    const near = list.filter(y => Math.abs(y.t - x.t) <= 28 * 86400000);
    if (near.length < 3) continue;
    (rel[x.sid] ||= []).push(x.b / avg(near.map(y => y.b)) - 1);
  }
  return sessions.filter(s => rel[s.id]).map(s => ({ key: keyOf(new Date(s.date)), rel: avg(rel[s.id]) }));
}

export function trainingByPhase(sessions, diary, info) {
  const out = Object.fromEntries(PHASES.map(p => [p, []])); let n = 0;
  if (!info.hasData) return { phases: {}, n };
  for (const x of sessionStrength(sessions)) {
    const st = dayStatus(info, diary, x.key);
    if (st.phase) { out[st.phase].push(x.rel); n++; }
  }
  return { phases: Object.fromEntries(PHASES.map(p => [p, { n: out[p].length, avg: avg(out[p]) }])), n };
}
