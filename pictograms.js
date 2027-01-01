// Piktogramme für die Übungen (eigene Zeichnungen, 64 × 64).
// Person = volle Linien, Gerät = halbtransparente Linien.
// Neue Übung: Eintrag mit derselben ID wie in exercises.js ergänzen.

const H = (x, y) => `<circle cx="${x}" cy="${y}" r="4.6" fill="currentColor" stroke="none"/>`;
const B = d => `<path d="${d}"/>`;
const E = d => `<path class="eq" d="${d}"/>`;
const EC = (x, y, r) => `<circle class="eq" cx="${x}" cy="${y}" r="${r}"/>`;
const DB = (x, y) => `<path class="eq" d="M${x - 4} ${y}h8M${x - 4} ${y - 3}v6M${x + 4} ${y - 3}v6"/>`; // Kurzhantel
const ARROW = (x1, y1, x2, y2) => `<path class="arrow" d="M${x1} ${y1}L${x2} ${y2}"/>`;

export const PICTOS = {
  // Cardio
  laufband: E('M8 52h44l4-24h-8') + H(31, 10) + B('M30 16l-3 15M29 19l7 6M29 19l-7 5M27 31l7 10-2 9M27 31l-6 8-6 5'),
  stepper: E('M10 56h14v-9h14v-9h16') + H(34, 9) + B('M34 15l-1 15M33 18l6 7M33 18l-6 6M33 30l6 8h-0M39 38v0M33 30l-4 9 1 8'),
  fahrrad: EC(18, 46, 9) + EC(47, 46, 9) + E('M18 46l11-14h14l4 14M26 32h8') + H(36, 11) + B('M30 30l5-14M35 19l8 9M30 30l6 9-3 7'),
  // Draußen
  laufen: E('M6 55h52') + H(35, 10) + B('M34 16l-4 15M33 19l8 5M33 19l-8 5M30 31l9 8-2 11M30 31l-7 9-9 3'),
  radfahren: EC(15, 46, 9) + EC(49, 46, 9) + E('M15 46l11-14h15l8 14M26 32l-3-6h6') + H(38, 11) + B('M32 29l5-12M37 20l8 8M32 29l9 8-3 9'),
  schwimmen: E('M4 46c5-4 9-4 14 0s9 4 14 0 9-4 14 0 9 4 14 0') + H(13, 33) + B('M18 35h22M40 35l11-7M27 35l-7-9M40 35l10 4'),
  wandern: E('M4 57l17-13 10 6 29-22M41 22l3 32') + H(28, 10) + B('M27 16l-2 15M26 19l7 6M26 19l-6 5M25 31l6 9v9M25 31l-5 9-4 8'),
  rudergeraet: E('M6 52h52M48 52V38') + H(20, 19) + B('M25 41l-4-16M22 28l10 3 8 2M25 41l11-9 9 12'),

  // Bauch
  crunches: E('M6 55h52') + H(15, 35) + B('M33 52l-12-10M33 52l9-11 7 12M21 41l-4-4-1-6'),
  bauchmaschine: E('M14 56V12h10M14 46h18M32 46v10') + H(37, 22) + B('M26 45l7-15M31 32l-7-6 6-6M26 45h14v11'),
  hueftbeuger: E('M18 56V8M12 26h22M22 56V44') + H(25, 12) + B('M25 18v18M25 22l-6 4M25 36h12v12'),

  // Rücken
  rudern_breit: E('M40 16v26M22 44h14M44 40v14') + H(28, 14) + B('M27 40l1-20M28 23l-8 7 12 1M27 40l13 3 2 10'),
  rudern_eng: E('M56 46L38 32M50 40v14M12 44h22') + H(26, 15) + B('M22 42l3-21M25 24l12 8M22 42l17 3 8 4'),
  latzug_breit: E('M32 4v8M10 12h44M24 50h16M32 50v6') + H(32, 22) + B('M32 28v18M26 30l-8-8-6-10M38 30l8-8 6-10M32 46l-8 4v6M32 46l8 4v6'),
  latzug_eng: E('M32 4v6M28 10l4-1 4 1M24 50h16M32 50v6') + H(32, 22) + B('M32 28v18M27 30l-4-10 6-10M37 30l4-10-6-10M32 46l-8 4v6M32 46l8 4v6'),
  klimmzuege: E('M8 8h48') + H(32, 18) + B('M20 8l2 10 6 6M44 8l-2 10-6 6M32 24v16M32 40l-5 7 3 6M32 40l5 7-3 6'),
  kreuzheben: EC(38, 45, 9) + E('M38 45h0') + H(45, 16) + B('M24 33l16-11M40 22l-2 22M24 33l8 11-4 10'),
  rueckenstrecker: E('M22 40l14 8M36 48l6 8M48 50v6') + H(10, 37) + B('M30 44L15 39M30 44l22 8M18 39l5 4'),

  // Brust
  brustpresse: E('M18 16v30h16M34 46v10M46 18v14') + H(23, 15) + B('M21 44V22M22 25l12 1 12-2M21 44h12v12'),
  butterfly: E('M24 8h16v34') + H(32, 13) + B('M32 19v21M27 22l-11 3 2-12M37 22l11 3-2-12M32 40l-6 6v8M32 40l6 6v8') + E('M12 13h8M44 13h8'),
  bankdruecken: E('M8 44h36M14 44v10M38 44v10') + EC(25, 14, 8) + H(12, 37) + B('M17 40h20M25 39V23M37 40l8 4 2 10'),
  schraegbank: E('M12 28l18 16h12M20 44v10M38 44v10') + EC(21, 12, 8) + H(12, 26) + B('M16 31l14 11M21 34V20M30 42l10 2 3 10'),

  // Schultern
  schulterpresse: E('M22 48h20M32 48v8M14 10h8M42 10h8') + H(32, 18) + B('M32 24v22M26 27l-8-6v-11M38 27l8-6v-11M32 46l-6 2v8M32 46l6 2v8'),
  seitheben_geraet: E('M10 56l2-30M54 56l-2-30') + H(32, 12) + B('M32 18v20M27 21l-15 5M37 21l15 5M32 38l-5 8v9M32 38l5 8v9'),
  seitheben_kh: H(32, 12) + B('M32 18v20M27 21l-15 4M37 21l15 4M32 38l-5 8v9M32 38l5 8v9') + DB(11, 25) + DB(53, 25),

  // Arme
  bizeps_kabel: E('M41 20l11 36M52 56h6') + H(30, 9) + B('M30 15v19M30 18v10l11-8M30 34l-3 10v11M30 34l3 10v11'),
  bizeps_kh: H(30, 9) + B('M30 15v19M30 18v10l11-8M30 34l-3 10v11M30 34l3 10v11') + DB(42, 19),
  trizeps_kabel: E('M46 4L37 36M42 4h8') + H(30, 10) + B('M30 16v19M30 19l1 10 6 7M30 35l-3 10v10M30 35l3 10v10'),
  dips_maschine: E('M16 40h10M38 40h10M26 44h12M32 44v12') + H(32, 12) + B('M32 18v24M27 21l-4 9 3 10M37 21l4 9-3 10M32 42l-6 4v9M32 42l6 4v9'),

  // Beine
  beinpresse: E('M6 22l16 28M24 52L58 18M38 20l8 16') + H(10, 20) + B('M13 27l10 17M23 44l5-15 12 2'),
  kniebeuge_maschine: E('M14 54h40M22 8l14 40M46 8l-8 30') + H(34, 13) + B('M31 18l-4 18M27 36l12 4-4 14M30 21l8 1'),
  beinstrecker: E('M16 18l2 22h14M28 40v16') + EC(50, 33, 3) + H(23, 14) + B('M21 38V20M21 38h13l13-6'),
  beinbeuger: E('M16 18l2 22h12M26 40v16') + EC(36, 33, 3) + EC(33, 50, 3) + H(23, 14) + B('M21 38V20M21 38h13l-2 15'),
  adduktoren: E('M24 34h16') + H(32, 12) + B('M32 18v18M27 22l-7 10M37 22l7 10M32 36l-14 7-2 12M32 36l14 7 2 12') + ARROW(9, 42, 14, 42) + ARROW(55, 42, 50, 42) + `<path class="arrow" d="M11 39l3 3-3 3M53 39l-3 3 3 3"/>`,
  abduktoren: E('M24 34h16') + H(32, 12) + B('M32 18v18M27 22l-7 10M37 22l7 10M32 36l-7 7-1 12M32 36l7 7 1 12') + ARROW(18, 44, 10, 44) + ARROW(46, 44, 54, 44) + `<path class="arrow" d="M13 41l-3 3 3 3M51 41l3 3-3 3"/>`,
  waden: E('M20 52h22v4H20zM22 16h20M32 4v8') + H(32, 10) + B('M32 16v18M32 34l-2 10 2 6 5 0') + `<path class="arrow" d="M48 40V26M44 30l4-4 4 4"/>`,

  // ---- Erweiterung Dezember 2026 ----
  // Cardio
  crosstrainer: E('M12 55h34M40 55L36 14l5-4M22 55l5-9') + H(26, 10) + B('M25 16l-1 16M25 19l11-2M25 19l8 4M24 32l7 9-2 9M24 32l-5 9-6 6'),
  seilspringen: E('M21 33C8 52 18 62 32 61s24-9 11-28') + H(32, 11) + B('M32 17v18M27 20l-6 13M37 20l6 13M32 35l-4 9v8M32 35l4 9v8'),
  // Bauch
  plank: E('M4 56h56') + H(12, 36) + B('M17 39L55 53M18 40v13h9'),
  seitstuetz: E('M4 56h56') + H(14, 22) + B('M18 29L54 53M18 29v24h-8M19 29l3-16'),
  beinheben: E('M10 6h44') + H(32, 16) + B('M28 6l1 7M36 6l-1 7M32 22v16M32 38h19M32 38l18 4'),
  russian_twist: E('M4 56h56') + H(20, 19) + B('M22 25l8 20M30 45l12-7 8 10M24 29l12 3') + DB(40, 32) + `<path class="arrow" d="M34 16q8-6 15 1M46 13l3 4-4 2"/>`,
  ab_roller: E('M4 56h56') + EC(49, 50, 5) + H(43, 30) + B('M8 54h7l7-13 17-5M39 36l9 11'),
  // Rücken
  lh_rudern: EC(25, 44, 7) + H(13, 20) + B('M18 23l22 5M40 28l-4 13 3 13M20 24l4 14'),
  kh_rudern: E('M4 40h30M10 40v14M28 40v14') + H(10, 22) + B('M15 25l20 2M35 27l9 12v15M35 27l-5 13M15 25l-2 14M22 26l2 10') + DB(24, 38),
  tbar: E('M58 54L28 40') + EC(52, 51, 5) + H(13, 20) + B('M18 23l22 5M40 28l-4 13 3 13M20 24l7 15'),
  ueberzuege: E('M52 4v52M52 8L45 31') + H(27, 13) + B('M28 19l2 19M29 22l15 10M30 38l-3 8v9M30 38l3 8v9'),
  shrugs: H(32, 13) + B('M32 19v19M27 21l-3 14M37 21l3 14M32 38l-5 8v9M32 38l5 8v9') + DB(24, 38) + DB(40, 38) + `<path class="arrow" d="M16 22v-9M13 16l3-3 3 3M48 22v-9M45 16l3-3 3 3"/>`,
  // Brust
  kh_bank: E('M8 44h36M14 44v10M38 44v10') + H(12, 37) + B('M17 40h20M24 39V25M37 40l8 4 2 10') + DB(24, 22),
  negativbank: E('M8 50L44 38M14 48v6M38 40v14') + EC(26, 18, 7) + H(12, 44) + B('M17 46l20-6M26 43V26M37 40l9 0 2 14'),
  crossover: E('M6 4v52M58 4v52M8 8l19 26M56 8L37 34') + H(32, 12) + B('M32 18v20M27 21l-4 9 5 4M37 21l4 9-5 4M32 38l-5 8v9M32 38l5 8v9'),
  liegestuetze: E('M4 56h56') + H(13, 30) + B('M18 34L55 53M18 34l2 20'),
  // Schultern
  kh_schulter: H(32, 18) + B('M32 24v22M26 27l-8-6v-9M38 27l8-6v-9M32 46l-5 2v8M32 46l5 2v8') + DB(18, 10) + DB(46, 10),
  military: E('M6 10h52M9 4v12M55 4v12') + H(32, 21) + B('M32 27v16M27 29l-7-6v-12M37 29l7-6v-12M32 43l-5 5v8M32 43l5 5v8'),
  reverse_fly: E('M24 8h16v34M10 17v12M54 17v12') + H(32, 13) + B('M32 19v21M27 22l-16 1M37 22l16 1M32 40l-6 6v8M32 40l6 6v8'),
  // Face Pulls: Kabelzugturm mit Seil auf Gesichtshöhe, Ellbogen hoch und nach hinten, Seil zum Gesicht ziehen
  face_pulls: E('M6 4v52M2 56h10M6 14h3') + EC(11, 14, 2.2) + E('M13 14H30') + B('M41 18l1 18M42 36l-5 9v10M42 36l5 9v10M41 21l8-6-19-1') + H(41, 12) + `<path class="arrow" d="M21 24h9M27 21l3 3-3 3"/>`,
  frontheben: H(26, 10) + B('M26 16v19M26 19h17M26 35l-3 10v10M26 35l3 10v10') + E('M46 15v8M43 15h6M43 23h6'),
  // Arme
  lh_curls: H(30, 9) + B('M30 15v19M30 18v10l11-8M30 34l-3 10v11M30 34l3 10v11') + EC(42, 19, 5),
  hammer: H(30, 9) + B('M30 15v19M30 18v10l11-8M30 34l-3 10v11M30 34l3 10v11') + E('M42 12v13M39 12h6M39 25h6'),
  // Schrägbankcurls: rückwärts auf der Schrägbank, Arm hängt senkrecht hinter dem Körper
  schraeg_curls: E('M10 8l22 34h16M40 42v12M32 54h16') + B('M21 18l12 21h13l4 15M23 21v22') + DB(23, 47) + H(18, 12),
  scott: E('M26 26l13 13M30 46v10M20 46h20') + H(20, 14) + B('M21 20v20h10M23 23l13 12 8-10') + EC(46, 22, 4),
  french: E('M8 46h36M14 46v8M38 46v8') + H(12, 39) + B('M17 42h20M25 41V27l-9-3M37 42l8 3 2 9') + EC(14, 22, 5),
  trizeps_ueberkopf: E('M8 56V4M8 40L25 9') + H(29, 19) + B('M32 25v20M32 27l3-17-9-2M32 45l-4 10M32 45l4 10'),
  dips_frei: E('M12 34h12M40 34h12M16 34v22M48 34v22') + H(32, 12) + B('M32 18v20M27 21l-6 6v7M37 21l6 6v7M32 38l-3 8 3 6M32 38l3 8-3 6'),
  // Beine
  kniebeuge_lh: E('M6 20h52M9 13v14M55 13v14') + H(32, 11) + B('M32 17v15M24 20l4-3h8l4 3M32 32l-10 7 2 12M32 32l10 7-2 12'),
  rdl: EC(36, 41, 7) + H(46, 17) + B('M24 30l17-10M41 20l-4 19M24 30l3 12v12'),
  hip_thrust: E('M4 36h14M10 36v18') + EC(34, 25, 6) + H(10, 29) + B('M15 33h19M34 32l12 2v20'),
  ausfallschritte: H(30, 9) + B('M30 15v19M30 18l2 12M30 34l10 8v12M30 34l-8 16-8 2') + DB(32, 32),
  split_squat: E('M4 40h14M10 40v14') + H(32, 8) + B('M32 14v18M32 17l2 12M32 32l10 8v14M32 32l-8 16-10-8') + DB(34, 30),
  goblet: H(32, 11) + B('M32 17v15M27 20l-2 7h7M37 20l2 7h-7M32 32l-10 7 2 12M32 32l10 7-2 12') + E('M32 21v8M28 21h8M28 29h8'),
  waden_sitzend: E('M10 34h18M18 34v20M30 28h12') + H(18, 12) + B('M18 18v14h18l2 16 4 2') + `<path class="arrow" d="M52 50V38M48 42l4-4 4 4"/>`,
  kickback: E('M8 6v50M8 44L55 33M8 50h10') + H(22, 16) + B('M26 20l14 10M40 30l-2 24M40 30l15 3M27 22l-14 4'),
};

// Ersatz für eigene Übungen ohne Piktogramm
export const FALLBACK = {
  cardio: E('M14 32h8l4-10 6 20 4-10h14'),
  default: E('M10 32h44M16 22v20M48 22v20M10 26v12M54 26v12'),
};

export function pictoSvg(ex) {
  const inner = PICTOS[ex?.id] || (ex?.type === 'cardio' ? FALLBACK.cardio : FALLBACK.default);
  return `<svg class="picto" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
}
