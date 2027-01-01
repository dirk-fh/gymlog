// Übungskatalog. Neue Übung = neuer Eintrag in dieser Liste.
// Das Piktogramm steht unter derselben ID in pictograms.js.
// step: kleinster sinnvoller Gewichtssprung in kg (bei Kurzhanteln pro Hantel).
// compound: Mehrgelenksübung (größere Sprünge, längere Pausen).

export const GROUPS = {
  brust:     { label: 'Brust',     color: '#C98F8A' },
  ruecken:   { label: 'Rücken',    color: '#8DA9B9' },
  schultern: { label: 'Schultern', color: '#C9AE86' },
  arme:      { label: 'Arme',      color: '#A99BBE' },
  beine:     { label: 'Beine',     color: '#98B092' },
  bauch:     { label: 'Bauch',     color: '#C69878' },
  cardio:    { label: 'Cardio',    color: '#B7AE9D' },
};

// Einzelne Muskeln für die Erholungs-Ansicht.
// h: Erholungszeit in Stunden nach einem normalen Training (ca. 4–6 Arbeitssätze).
// Große, stark belastete Muskeln brauchen länger als kleine.
export const MUSCLES = {
  brust:           { label: 'Brust',              group: 'brust',     h: 48 },
  schulter_vorne:  { label: 'Vordere Schulter',   group: 'schultern', h: 36 },
  schulter_seite:  { label: 'Seitliche Schulter', group: 'schultern', h: 36 },
  schulter_hinten: { label: 'Hintere Schulter',   group: 'schultern', h: 36 },
  nacken:          { label: 'Nacken / Trapez',    group: 'ruecken',   h: 36 },
  oberer_ruecken:  { label: 'Oberer Rücken',      group: 'ruecken',   h: 48 },
  lat:             { label: 'Latissimus',         group: 'ruecken',   h: 48 },
  unterer_ruecken: { label: 'Unterer Rücken',     group: 'ruecken',   h: 60 },
  bizeps:          { label: 'Bizeps',             group: 'arme',      h: 36 },
  trizeps:         { label: 'Trizeps',            group: 'arme',      h: 36 },
  bauch:           { label: 'Bauch',              group: 'bauch',     h: 24 },
  hueftbeuger:     { label: 'Hüftbeuger',         group: 'bauch',     h: 36 },
  quadrizeps:      { label: 'Oberschenkel vorne', group: 'beine',     h: 60 },
  beinbeuger:      { label: 'Oberschenkel hinten', group: 'beine',    h: 60 },
  gesaess:         { label: 'Gesäß',              group: 'beine',     h: 48 },
  adduktoren:      { label: 'Adduktoren',         group: 'beine',     h: 36 },
  abduktoren:      { label: 'Abduktoren',         group: 'beine',     h: 36 },
  waden:           { label: 'Waden',              group: 'beine',     h: 36 },
};

// Welche Muskeln eine Übung trainiert: 1 = Hauptmuskel, 0.5 = hilft mit.
export const EXERCISE_MUSCLES = {
  crunches:        { bauch: 1 },
  bauchmaschine:   { bauch: 1 },
  hueftbeuger:     { hueftbeuger: 1, bauch: 0.5 },
  rudern_breit:    { oberer_ruecken: 1, schulter_hinten: 1, lat: 0.5, nacken: 0.5, bizeps: 0.5 },
  rudern_eng:      { lat: 1, oberer_ruecken: 1, bizeps: 0.5, schulter_hinten: 0.5 },
  latzug_breit:    { lat: 1, oberer_ruecken: 0.5, bizeps: 0.5 },
  latzug_eng:      { lat: 1, bizeps: 0.5, oberer_ruecken: 0.5 },
  klimmzuege:      { lat: 1, bizeps: 0.5, oberer_ruecken: 0.5, bauch: 0.5 },
  kreuzheben:      { unterer_ruecken: 1, gesaess: 1, beinbeuger: 1, nacken: 0.5, quadrizeps: 0.5, oberer_ruecken: 0.5 },
  rueckenstrecker: { unterer_ruecken: 1, gesaess: 0.5, beinbeuger: 0.5 },
  brustpresse:     { brust: 1, trizeps: 0.5, schulter_vorne: 0.5 },
  butterfly:       { brust: 1, schulter_vorne: 0.5 },
  bankdruecken:    { brust: 1, trizeps: 0.5, schulter_vorne: 0.5 },
  schraegbank:     { brust: 1, schulter_vorne: 1, trizeps: 0.5 },
  schulterpresse:  { schulter_vorne: 1, schulter_seite: 0.5, trizeps: 0.5, nacken: 0.5 },
  seitheben_geraet:{ schulter_seite: 1, nacken: 0.5 },
  seitheben_kh:    { schulter_seite: 1, nacken: 0.5 },
  bizeps_kabel:    { bizeps: 1 },
  bizeps_kh:       { bizeps: 1 },
  trizeps_kabel:   { trizeps: 1 },
  dips_maschine:   { trizeps: 1, brust: 0.5, schulter_vorne: 0.5 },
  beinpresse:      { quadrizeps: 1, gesaess: 0.5, adduktoren: 0.5 },
  kniebeuge_maschine: { quadrizeps: 1, gesaess: 1, adduktoren: 0.5, unterer_ruecken: 0.5 },
  beinstrecker:    { quadrizeps: 1 },
  beinbeuger:      { beinbeuger: 1, waden: 0.5 },
  adduktoren:      { adduktoren: 1 },
  abduktoren:      { abduktoren: 1, gesaess: 0.5 },
  waden:           { waden: 1 },
  // Erweiterung Dezember 2026
  kniebeuge_lh:    { quadrizeps: 1, gesaess: 1, adduktoren: 0.5, beinbeuger: 0.5, unterer_ruecken: 0.5 },
  rdl:             { beinbeuger: 1, gesaess: 1, unterer_ruecken: 0.5 },
  hip_thrust:      { gesaess: 1, beinbeuger: 0.5, quadrizeps: 0.5 },
  ausfallschritte: { quadrizeps: 1, gesaess: 1, adduktoren: 0.5, beinbeuger: 0.5 },
  split_squat:     { quadrizeps: 1, gesaess: 1, adduktoren: 0.5 },
  goblet:          { quadrizeps: 1, gesaess: 1, adduktoren: 0.5, bauch: 0.5 },
  waden_sitzend:   { waden: 1 },
  kickback:        { gesaess: 1, beinbeuger: 0.5 },
  lh_rudern:       { oberer_ruecken: 1, lat: 1, schulter_hinten: 0.5, bizeps: 0.5, unterer_ruecken: 0.5 },
  kh_rudern:       { lat: 1, oberer_ruecken: 1, bizeps: 0.5, schulter_hinten: 0.5 },
  tbar:            { oberer_ruecken: 1, lat: 1, schulter_hinten: 0.5, bizeps: 0.5, unterer_ruecken: 0.5 },
  face_pulls:      { schulter_hinten: 1, oberer_ruecken: 1, nacken: 0.5 },
  shrugs:          { nacken: 1 },
  ueberzuege:      { lat: 1, trizeps: 0.5 },
  kh_bank:         { brust: 1, trizeps: 0.5, schulter_vorne: 0.5 },
  crossover:       { brust: 1, schulter_vorne: 0.5 },
  liegestuetze:    { brust: 1, trizeps: 0.5, schulter_vorne: 0.5, bauch: 0.5 },
  negativbank:     { brust: 1, trizeps: 0.5 },
  kh_schulter:     { schulter_vorne: 1, schulter_seite: 0.5, trizeps: 0.5 },
  military:        { schulter_vorne: 1, schulter_seite: 0.5, trizeps: 0.5, nacken: 0.5, bauch: 0.5 },
  reverse_fly:     { schulter_hinten: 1, oberer_ruecken: 0.5 },
  frontheben:      { schulter_vorne: 1 },
  lh_curls:        { bizeps: 1 },
  hammer:          { bizeps: 1 },
  scott:           { bizeps: 1 },
  schraeg_curls:   { bizeps: 1 },
  french:          { trizeps: 1 },
  trizeps_ueberkopf: { trizeps: 1 },
  dips_frei:       { trizeps: 1, brust: 1, schulter_vorne: 0.5 },
  plank:           { bauch: 1, schulter_vorne: 0.5 },
  beinheben:       { bauch: 1, hueftbeuger: 1 },
  russian_twist:   { bauch: 1, hueftbeuger: 0.5 },
  seitstuetz:      { bauch: 1, abduktoren: 0.5 },
  ab_roller:       { bauch: 1, lat: 0.5, hueftbeuger: 0.5 },
};

// Für eigene Übungen ohne Zuordnung: Hauptmuskeln der Muskelgruppe.
export const GROUP_MUSCLES = {
  brust: { brust: 1 }, schultern: { schulter_vorne: 1, schulter_seite: 1 }, arme: { bizeps: 1, trizeps: 1 },
  ruecken: { lat: 1, oberer_ruecken: 1 }, beine: { quadrizeps: 1, gesaess: 1 }, bauch: { bauch: 1 }, cardio: {},
};
export const musclesOf = e => (e && (e.muscles || EXERCISE_MUSCLES[e.id] || GROUP_MUSCLES[e.group])) || {};

export const EXERCISES = [
  // Cardio
  { id: 'laufband',       name: 'Laufband',                   group: 'cardio',    type: 'cardio' },
  { id: 'stepper',        name: 'Stepper',                    group: 'cardio',    type: 'cardio' },
  { id: 'fahrrad',        name: 'Fahrradergometer',           group: 'cardio',    type: 'cardio' },
  { id: 'rudergeraet',    name: 'Rudergerät',                 group: 'cardio',    type: 'cardio' },
  { id: 'crosstrainer',   name: 'Crosstrainer',               group: 'cardio',    type: 'cardio' },
  { id: 'seilspringen',   name: 'Seilspringen',               group: 'cardio',    type: 'cardio' },

  // Bauch
  // hold: Halteübung – statt Wiederholungen werden Sekunden erfasst
  { id: 'crunches',       name: 'Crunches auf der Matte',     group: 'bauch',     type: 'kraft', equip: 'Körpergewicht', step: 2.5, bodyweight: true },
  { id: 'bauchmaschine',  name: 'Bauchmaschine',              group: 'bauch',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'hueftbeuger',    name: 'Hüftbeuger',                 group: 'bauch',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'plank',          name: 'Plank (Unterarmstütz)',      group: 'bauch',     type: 'kraft', equip: 'Körpergewicht', step: 2.5, bodyweight: true, hold: true },
  { id: 'seitstuetz',     name: 'Seitstütz',                  group: 'bauch',     type: 'kraft', equip: 'Körpergewicht', step: 2.5, bodyweight: true, hold: true },
  { id: 'beinheben',      name: 'Beinheben hängend',          group: 'bauch',     type: 'kraft', equip: 'Körpergewicht', step: 2.5, bodyweight: true },
  { id: 'russian_twist',  name: 'Russian Twists',             group: 'bauch',     type: 'kraft', equip: 'Kurzhantel', step: 1 },
  { id: 'ab_roller',      name: 'Ab Roller',                  group: 'bauch',     type: 'kraft', equip: 'Körpergewicht', step: 2.5, bodyweight: true },

  // Rücken
  { id: 'rudern_breit',   name: 'Rudern breit',               group: 'ruecken',   type: 'kraft', equip: 'Maschine',  step: 2.5, compound: true },
  { id: 'rudern_eng',     name: 'Rudern eng',                 group: 'ruecken',   type: 'kraft', equip: 'Kabelzug',  step: 2.5, compound: true },
  { id: 'latzug_breit',   name: 'Latzug breit',               group: 'ruecken',   type: 'kraft', equip: 'Kabelzug',  step: 2.5, compound: true },
  { id: 'latzug_eng',     name: 'Latzug eng',                 group: 'ruecken',   type: 'kraft', equip: 'Kabelzug',  step: 2.5, compound: true },
  { id: 'klimmzuege',     name: 'Klimmzüge',                  group: 'ruecken',   type: 'kraft', equip: 'Körpergewicht', step: 2.5, compound: true, bodyweight: true },
  { id: 'kreuzheben',     name: 'Kreuzheben',                 group: 'ruecken',   type: 'kraft', equip: 'Langhantel', step: 5, compound: true },
  { id: 'rueckenstrecker',name: 'Rückenstrecker',             group: 'ruecken',   type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'lh_rudern',      name: 'Langhantelrudern',           group: 'ruecken',   type: 'kraft', equip: 'Langhantel', step: 2.5, compound: true },
  { id: 'kh_rudern',      name: 'Kurzhantelrudern einarmig',  group: 'ruecken',   type: 'kraft', equip: 'Kurzhantel', step: 2, compound: true },
  { id: 'tbar',           name: 'T-Bar-Rudern',               group: 'ruecken',   type: 'kraft', equip: 'Langhantel', step: 2.5, compound: true },
  { id: 'ueberzuege',     name: 'Überzüge am Kabel',          group: 'ruecken',   type: 'kraft', equip: 'Kabelzug',  step: 2.5 },
  { id: 'shrugs',         name: 'Shrugs (Schulterheben)',     group: 'ruecken',   type: 'kraft', equip: 'Kurzhantel', step: 2 },

  // Brust
  { id: 'brustpresse',    name: 'Brustpresse',                group: 'brust',     type: 'kraft', equip: 'Maschine',  step: 2.5, compound: true },
  { id: 'butterfly',      name: 'Butterfly',                  group: 'brust',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'bankdruecken',   name: 'Bankdrücken',                group: 'brust',     type: 'kraft', equip: 'Langhantel', step: 2.5, compound: true },
  { id: 'schraegbank',    name: 'Schrägbankdrücken',          group: 'brust',     type: 'kraft', equip: 'Langhantel', step: 2.5, compound: true },
  { id: 'kh_bank',        name: 'Kurzhantel-Bankdrücken',     group: 'brust',     type: 'kraft', equip: 'Kurzhantel', step: 2, compound: true },
  { id: 'negativbank',    name: 'Negativ-Bankdrücken',        group: 'brust',     type: 'kraft', equip: 'Langhantel', step: 2.5, compound: true },
  { id: 'crossover',      name: 'Kabelzug-Crossover',         group: 'brust',     type: 'kraft', equip: 'Kabelzug',  step: 2.5 },
  { id: 'liegestuetze',   name: 'Liegestütze',                group: 'brust',     type: 'kraft', equip: 'Körpergewicht', step: 2.5, compound: true, bodyweight: true },

  // Schultern
  { id: 'schulterpresse', name: 'Schulterpresse',             group: 'schultern', type: 'kraft', equip: 'Maschine',  step: 2.5, compound: true },
  { id: 'seitheben_geraet', name: 'Seitheben am Gerät',       group: 'schultern', type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'seitheben_kh',   name: 'Seitheben Kurzhantel',       group: 'schultern', type: 'kraft', equip: 'Kurzhantel', step: 1 },
  { id: 'kh_schulter',    name: 'Schulterdrücken Kurzhantel', group: 'schultern', type: 'kraft', equip: 'Kurzhantel', step: 2, compound: true },
  { id: 'military',       name: 'Military Press',             group: 'schultern', type: 'kraft', equip: 'Langhantel', step: 2.5, compound: true },
  { id: 'reverse_fly',    name: 'Reverse Butterfly',          group: 'schultern', type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'face_pulls',     name: 'Face Pulls',                 group: 'schultern', type: 'kraft', equip: 'Kabelzug',  step: 2.5 },
  { id: 'frontheben',     name: 'Frontheben',                 group: 'schultern', type: 'kraft', equip: 'Kurzhantel', step: 1 },

  // Arme
  { id: 'bizeps_kabel',   name: 'Bizepscurls am Kabelzug',    group: 'arme',      type: 'kraft', equip: 'Kabelzug',  step: 2.5 },
  { id: 'bizeps_kh',      name: 'Bizepscurls Kurzhantel',     group: 'arme',      type: 'kraft', equip: 'Kurzhantel', step: 1 },
  { id: 'trizeps_kabel',  name: 'Trizepsdrücken am Kabelzug', group: 'arme',      type: 'kraft', equip: 'Kabelzug',  step: 2.5 },
  { id: 'dips_maschine',  name: 'Dips an der Maschine',       group: 'arme',      type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'lh_curls',       name: 'Langhantel-Curls (SZ)',      group: 'arme',      type: 'kraft', equip: 'SZ-Stange', step: 2.5 },
  { id: 'hammer',         name: 'Hammer-Curls',               group: 'arme',      type: 'kraft', equip: 'Kurzhantel', step: 1 },
  { id: 'scott',          name: 'Scott-Curls',                group: 'arme',      type: 'kraft', equip: 'SZ-Stange', step: 2.5 },
  { id: 'schraeg_curls',  name: 'Schrägbankcurls',            group: 'arme',      type: 'kraft', equip: 'Kurzhantel', step: 1 },
  { id: 'french',         name: 'French Press (Stirndrücken)', group: 'arme',     type: 'kraft', equip: 'SZ-Stange', step: 2.5 },
  { id: 'trizeps_ueberkopf', name: 'Trizepsdrücken über Kopf', group: 'arme',     type: 'kraft', equip: 'Kabelzug',  step: 2.5 },
  { id: 'dips_frei',      name: 'Dips am Barren',             group: 'arme',      type: 'kraft', equip: 'Körpergewicht', step: 2.5, compound: true, bodyweight: true },

  // Beine
  { id: 'beinpresse',     name: 'Beinpresse',                 group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 5, compound: true },
  { id: 'kniebeuge_maschine', name: 'Kniebeugen an der Maschine', group: 'beine', type: 'kraft', equip: 'Maschine',  step: 5, compound: true },
  { id: 'beinstrecker',   name: 'Beinstrecker',               group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'beinbeuger',     name: 'Beinbeuger',                 group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'adduktoren',     name: 'Adduktoren',                 group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'abduktoren',     name: 'Abduktoren',                 group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'waden',          name: 'Wadenheben',                 group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'kniebeuge_lh',   name: 'Kniebeugen mit Langhantel',  group: 'beine',     type: 'kraft', equip: 'Langhantel', step: 2.5, compound: true },
  { id: 'rdl',            name: 'Rumänisches Kreuzheben',     group: 'beine',     type: 'kraft', equip: 'Langhantel', step: 2.5, compound: true },
  { id: 'hip_thrust',     name: 'Hip Thrust',                 group: 'beine',     type: 'kraft', equip: 'Langhantel', step: 2.5, compound: true },
  { id: 'ausfallschritte', name: 'Ausfallschritte',           group: 'beine',     type: 'kraft', equip: 'Kurzhantel', step: 1, compound: true },
  { id: 'split_squat',    name: 'Bulgarian Split Squats',     group: 'beine',     type: 'kraft', equip: 'Kurzhantel', step: 1, compound: true },
  { id: 'goblet',         name: 'Goblet Squat',               group: 'beine',     type: 'kraft', equip: 'Kurzhantel', step: 2, compound: true },
  { id: 'waden_sitzend',  name: 'Wadenheben sitzend',         group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'kickback',       name: 'Kickback am Kabel',          group: 'beine',     type: 'kraft', equip: 'Kabelzug',  step: 2.5 },
];

// Training draußen: wird manuell eingetragen, erscheint nicht im Übungskatalog.
// unit: pace = min/km, speed = km/h, swim = min/100 m
export const OUTDOOR = [
  { id: 'laufen',    name: 'Laufen',    group: 'cardio', type: 'cardio', outdoor: true, unit: 'pace',  muscles: { quadrizeps: 1, waden: 1, beinbeuger: 0.5, gesaess: 0.5, hueftbeuger: 0.5 } },
  { id: 'radfahren', name: 'Radfahren', group: 'cardio', type: 'cardio', outdoor: true, unit: 'speed', muscles: { quadrizeps: 1, gesaess: 0.5, waden: 0.5 } },
  { id: 'schwimmen', name: 'Schwimmen', group: 'cardio', type: 'cardio', outdoor: true, unit: 'swim',  muscles: { lat: 1, schulter_vorne: 0.5, oberer_ruecken: 0.5, trizeps: 0.5, brust: 0.5 } },
  { id: 'wandern',   name: 'Wandern',   group: 'cardio', type: 'cardio', outdoor: true, unit: 'pace',  muscles: { quadrizeps: 0.5, gesaess: 0.5, waden: 0.5 } },
];