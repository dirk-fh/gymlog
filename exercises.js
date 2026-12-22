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
