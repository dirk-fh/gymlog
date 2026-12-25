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

  // Bauch
  { id: 'crunches',       name: 'Crunches auf der Matte',     group: 'bauch',     type: 'kraft', equip: 'Körpergewicht', step: 2.5, bodyweight: true },
  { id: 'bauchmaschine',  name: 'Bauchmaschine',              group: 'bauch',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'hueftbeuger',    name: 'Hüftbeuger',                 group: 'bauch',     type: 'kraft', equip: 'Maschine',  step: 2.5 },

  // Rücken
  { id: 'rudern_breit',   name: 'Rudern breit',               group: 'ruecken',   type: 'kraft', equip: 'Maschine',  step: 2.5, compound: true },
  { id: 'rudern_eng',     name: 'Rudern eng',                 group: 'ruecken',   type: 'kraft', equip: 'Kabelzug',  step: 2.5, compound: true },
  { id: 'latzug_breit',   name: 'Latzug breit',               group: 'ruecken',   type: 'kraft', equip: 'Kabelzug',  step: 2.5, compound: true },
  { id: 'latzug_eng',     name: 'Latzug eng',                 group: 'ruecken',   type: 'kraft', equip: 'Kabelzug',  step: 2.5, compound: true },
  { id: 'klimmzuege',     name: 'Klimmzüge',                  group: 'ruecken',   type: 'kraft', equip: 'Körpergewicht', step: 2.5, compound: true, bodyweight: true },
  { id: 'kreuzheben',     name: 'Kreuzheben',                 group: 'ruecken',   type: 'kraft', equip: 'Langhantel', step: 5, compound: true },
  { id: 'rueckenstrecker',name: 'Rückenstrecker',             group: 'ruecken',   type: 'kraft', equip: 'Maschine',  step: 2.5 },

  // Brust
  { id: 'brustpresse',    name: 'Brustpresse',                group: 'brust',     type: 'kraft', equip: 'Maschine',  step: 2.5, compound: true },
  { id: 'butterfly',      name: 'Butterfly',                  group: 'brust',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'bankdruecken',   name: 'Bankdrücken',                group: 'brust',     type: 'kraft', equip: 'Langhantel', step: 2.5, compound: true },
  { id: 'schraegbank',    name: 'Schrägbankdrücken',          group: 'brust',     type: 'kraft', equip: 'Langhantel', step: 2.5, compound: true },

  // Schultern
  { id: 'schulterpresse', name: 'Schulterpresse',             group: 'schultern', type: 'kraft', equip: 'Maschine',  step: 2.5, compound: true },
  { id: 'seitheben_geraet', name: 'Seitheben am Gerät',       group: 'schultern', type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'seitheben_kh',   name: 'Seitheben Kurzhantel',       group: 'schultern', type: 'kraft', equip: 'Kurzhantel', step: 1 },

  // Arme
  { id: 'bizeps_kabel',   name: 'Bizepscurls am Kabelzug',    group: 'arme',      type: 'kraft', equip: 'Kabelzug',  step: 2.5 },
  { id: 'bizeps_kh',      name: 'Bizepscurls Kurzhantel',     group: 'arme',      type: 'kraft', equip: 'Kurzhantel', step: 1 },
  { id: 'trizeps_kabel',  name: 'Trizepsdrücken am Kabelzug', group: 'arme',      type: 'kraft', equip: 'Kabelzug',  step: 2.5 },
  { id: 'dips_maschine',  name: 'Dips an der Maschine',       group: 'arme',      type: 'kraft', equip: 'Maschine',  step: 2.5 },

  // Beine
  { id: 'beinpresse',     name: 'Beinpresse',                 group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 5, compound: true },
  { id: 'kniebeuge_maschine', name: 'Kniebeugen an der Maschine', group: 'beine', type: 'kraft', equip: 'Maschine',  step: 5, compound: true },
  { id: 'beinstrecker',   name: 'Beinstrecker',               group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'beinbeuger',     name: 'Beinbeuger',                 group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'adduktoren',     name: 'Adduktoren',                 group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'abduktoren',     name: 'Abduktoren',                 group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
  { id: 'waden',          name: 'Wadenheben',                 group: 'beine',     type: 'kraft', equip: 'Maschine',  step: 2.5 },
];

// Training draußen: wird manuell eingetragen, erscheint nicht im Übungskatalog.
// unit: pace = min/km, speed = km/h, swim = min/100 m
export const OUTDOOR = [
  { id: 'laufen',    name: 'Laufen',    group: 'cardio', type: 'cardio', outdoor: true, unit: 'pace',  muscles: { quadrizeps: 1, waden: 1, beinbeuger: 0.5, gesaess: 0.5, hueftbeuger: 0.5 } },
  { id: 'radfahren', name: 'Radfahren', group: 'cardio', type: 'cardio', outdoor: true, unit: 'speed', muscles: { quadrizeps: 1, gesaess: 0.5, waden: 0.5 } },
  { id: 'schwimmen', name: 'Schwimmen', group: 'cardio', type: 'cardio', outdoor: true, unit: 'swim',  muscles: { lat: 1, schulter_vorne: 0.5, oberer_ruecken: 0.5, trizeps: 0.5, brust: 0.5 } },
  { id: 'wandern',   name: 'Wandern',   group: 'cardio', type: 'cardio', outdoor: true, unit: 'pace',  muscles: { quadrizeps: 0.5, gesaess: 0.5, waden: 0.5 } },
];