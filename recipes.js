// Rezepte: Webseiten-Daten (schema.org) in ein einheitliches Rezept umwandeln und
// daraus ein PDF im Obelix-Rezeptlayout erzeugen. Läuft komplett im Browser.

// ---------- Rezept-Format ----------
// { id, kind: 'recipe' | 'pdf', title, subtitle, category, intro, servings, prep, cook, total,
//   groups: [{ name, items: [] }], steps: [{ title, text }], tip, note,
//   image: Speicherpfad oder data-URL, pdf: Speicherpfad (nur kind 'pdf'),
//   source: { url, site }, fav, by, createdAt }

export const newRecipe = () => ({ kind: 'recipe', title: '', subtitle: '', category: '', intro: '', servings: '', prep: '', cook: '', total: '', groups: [], steps: [], tip: '', remark: '', note: '', image: null, source: null, fav: false });

const decode = s => { const t = document.createElement('textarea'); t.innerHTML = String(s ?? ''); return t.value; };
const clean = s => decode(String(s ?? '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t\u00a0]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
const first = v => Array.isArray(v) ? first(v[0]) : v;

// ISO-8601-Dauer (PT1H20M) → "80 Min." bzw. "ca. 2 Std. 10 Min."
export function minutesOf(iso) {
  const m = String(iso || '').match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!m) return null;
  const min = (Number(m[1] || 0) * 24 + Number(m[2] || 0)) * 60 + Number(m[3] || 0) + Math.round(Number(m[4] || 0) / 60);
  return min || null;
}
export const fmtMin = min => !min ? '' : min <= 90 ? `${min} Min.` : `${Math.floor(min / 60)} Std.${min % 60 ? ` ${min % 60} Min.` : ''}`;

function findRecipe(blocks) {
  const isRecipe = n => { const t = n?.['@type']; return t === 'Recipe' || (Array.isArray(t) && t.includes('Recipe')); };
  const walk = n => {
    if (!n || typeof n !== 'object') return null;
    if (Array.isArray(n)) { for (const x of n) { const r = walk(x); if (r) return r; } return null; }
    if (isRecipe(n)) return n;
    return walk(n['@graph']) || walk(n.mainEntity);
  };
  for (const b of blocks || []) {
    try { const r = walk(JSON.parse(b)); if (r) return r; }
    catch { try { const r = walk(JSON.parse(b.replace(/[\u0000-\u001f]+/g, ' '))); if (r) return r; } catch { /* weiter */ } }
  }
  return null;
}

function stepsOf(ins) {
  const out = [];
  const add = (name, text) => {
    // Zeilenumbrüche innerhalb eines Schritts zu Leerzeichen – im Formular steht ein Schritt pro Zeile
    text = clean(text).replace(/\n+/g, ' '); name = clean(name).replace(/\n+/g, ' ');
    if (!text && !name) return;
    if (!text) { text = name; name = ''; }
    if (name && (name === text || text.startsWith(name) || /^(schritt|step)\s*\d+$/i.test(name))) name = '';
    out.push({ title: name.replace(/[.:]$/, ''), text });
  };
  const walk = n => {
    if (!n) return;
    if (typeof n === 'string') { clean(n).split(/\n+/).forEach(l => add('', l.replace(/^\d+[.)]\s*/, ''))); return; }
    if (Array.isArray(n)) { n.forEach(walk); return; }
    const t = n['@type'];
    if (t === 'HowToSection' || n.itemListElement) { walk(n.itemListElement); return; }
    add(n.name, n.text || n.description || '');
  };
  walk(ins);
  return out;
}

// ---------- Zutaten-Gruppen aus dem Seitentext ----------
// Viele Seiten (z. B. Chefkoch) teilen die Zutaten in „Für den Teig:“, „Für die Creme:“ … auf,
// in den Rezeptdaten steht aber nur eine flache Liste. Die Import-Funktion schickt den sichtbaren
// Seitentext mit (Überschriften mit "## "). Hier werden die Zutaten der Reihe nach im Text gesucht
// und die Überschrift direkt davor als Gruppe übernommen.
const coreWord = item => {
  const w = String(item).replace(/\([^)]*\)/g, ' ').toLowerCase().match(/[a-zäöüß][a-zäöüß-]+/g) || [];
  return w.filter(x => !/^(etwas|evtl|ca|nach|belieben|und|oder|zum|zur|für)$/.test(x)).pop() || '';
};
const SKIP_HEAD = /^(zutaten|ingredients?|zubereitung|anleitung|portionen?|für \d|nährwerte|utensilien|tipp)/i;
export function groupName(h) {
  let n = String(h).replace(/^#+\s*/, '').replace(/\([^)]*\)/g, ' ').replace(/[:：]\s*$/, '').replace(/\s+/g, ' ').trim();
  n = n.replace(/^(für|for)\s+(den|die|das|dem|the)?\s*/i, '').replace(/[:：]/g, '').trim();
  return n ? n.charAt(0).toUpperCase() + n.slice(1) : '';
}
const isHeadLine = l => (/^## /.test(l) || (/[:：]$/.test(l) && l.length <= 60 && !/^\d/.test(l))) && l.replace(/^## /, '').length <= 70;
export function groupsFromOutline(items, outline) {
  const flat = (items || []).filter(Boolean);
  const lines = String(outline || '').split('\n');
  if (flat.length < 3 || lines.length < 3) return null;
  const cores = flat.map(coreWord);
  const hit = (line, i) => { const c = cores[i]; if (!c || line.length > 220 || /^## /.test(line)) return false; return new RegExp(`(^|[^a-zäöüß])${c.replace(/[-]/g, '\\-')}($|[^a-zäöüß])`, 'i').test(line); };
  // Bester Durchlauf: von jeder Stelle aus, an der die erste Zutat steht, der Reihe nach weitersuchen
  let best = null;
  for (let s = 0; s < lines.length; s++) {
    if (!hit(lines[s], 0)) continue;
    const pos = [s]; let p = 1, l = s + 1;
    for (; l < lines.length && p < flat.length && l - pos[pos.length - 1] < 40; l++) {
      for (let q = p; q < Math.min(p + 3, flat.length); q++) if (hit(lines[l], q)) { while (pos.length < q) pos.push(-1); pos.push(l); p = q + 1; break; }
    }
    const found = pos.filter(x => x >= 0).length;
    if (!best || found > best.found) best = { pos, found };
    if (found === flat.length) break;
  }
  if (!best || best.found < flat.length * 0.7) return null;
  // Überschrift zwischen der vorigen und dieser Zutat → neue Gruppe ab dieser Zutat
  const groups = []; let prevLine = -1;
  flat.map((_, i) => best.pos[i] ?? -1).forEach((li, i) => {
    let name = null;
    if (li >= 0) {
      const from = i === 0 ? Math.max(0, li - 12) : prevLine + 1;
      for (let x = li - 1; x >= from; x--) {
        const l = lines[x];
        if (isHeadLine(l)) { const raw = l.replace(/^## /, ''); if (!SKIP_HEAD.test(raw) && groupName(raw)) name = groupName(raw); break; }
      }
      prevLine = li;
    }
    if (name !== null || !groups.length) groups.push({ name: name || '', items: [] });
    groups[groups.length - 1].items.push(flat[i]);
  });
  return groups.filter(g => g.name).length >= 2 || (groups.length >= 2 && groups.some(g => g.name)) ? groups : null;
}

// Antwort der Import-Funktion → Rezept-Entwurf
export function parseImport(res) {
  const r = findRecipe(res.jsonld);
  const site = clean(res.meta?.siteName || '');
  const base = { ...newRecipe(), source: { url: res.url, site }, image: res.image || null };
  if (!r) return { ...base, title: clean(res.meta?.title), intro: clean(res.meta?.description), found: false };
  let title = clean(first(r.name) || res.meta?.title);
  let subtitle = '';
  const mi = title.search(/\s(mit|with)\s/i);
  if (mi > 8 && title.length > 26) { subtitle = title.slice(mi + 1); title = title.slice(0, mi); }
  const prep = minutesOf(first(r.prepTime)), cook = minutesOf(first(r.cookTime)), total = minutesOf(first(r.totalTime)) || (prep && cook ? prep + cook : null);
  const yieldTxt = clean([].concat(r.recipeYield || []).map(String).find(y => /\d/.test(y)) || first(r.recipeYield) || '');
  const author = clean(first(r.author)?.name || (typeof first(r.author) === 'string' ? first(r.author) : ''));
  const items = [].concat(r.recipeIngredient || r.ingredients || []).map(clean).filter(Boolean);
  return {
    ...base, found: true, title, subtitle,
    category: [first(r.recipeCategory), first(r.recipeCuisine)].map(clean).filter(Boolean).join(' · '),
    intro: clean(first(r.description) || res.meta?.description),
    servings: yieldTxt.replace(/\s*(portionen|portion|servings?|personen|stück)\b.*$/i, '').trim() || yieldTxt,
    prep: fmtMin(prep), cook: fmtMin(cook), total: fmtMin(total),
    groups: groupsFromOutline(items, res.outline) || [{ name: '', items }].filter(g => g.items.length),
    ...splitRemarks(stepsOf(r.recipeInstructions)),
    note: `Quelle: ${[author, site].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · ')}${res.url ? ` – ${res.url}` : ''}`,
  };
}

// ---------- PDF auslesen ----------
// Liest Text (mit Position und Schrift) und das größte Bild der ersten Seite aus einem PDF.
// Optimiert für das eigene Rezeptlayout (Kategorie, Titel, Eckdaten, „Zutaten“ in zwei Spalten,
// „Zubereitung“ mit 01, 02 …), versteht aber auch einfache andere Rezept-PDFs.
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/';
async function pdfLib() {
  const lib = await import(PDFJS + 'pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  return lib;
}

// Größtes Bild auf Seite 1 finden und als JPEG ausschneiden
async function pdfImage(lib, page) {
  const ops = await page.getOperatorList();
  const O = lib.OPS; let ctm = [1, 0, 0, 1, 0, 0]; const stack = []; let best = null;
  const mul = ([a, b, c, d, e, f], [A, B, C, D, E, F]) => [a * A + b * C, a * B + b * D, c * A + d * C, c * B + d * D, e * A + f * C + E, e * B + f * D + F];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i];
    if (fn === O.save) stack.push(ctm);
    else if (fn === O.restore) ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
    else if (fn === O.transform) ctm = mul(ops.argsArray[i], ctm);
    else if (fn === O.paintImageXObject || fn === O.paintJpegXObject || fn === O.paintInlineImageXObject) {
      const w = Math.abs(ctm[0]), h = Math.abs(ctm[3]);
      if (w * h > (best?.w * best?.h || 0)) best = { x: Math.min(ctm[4], ctm[4] + ctm[0]), y: Math.min(ctm[5], ctm[5] + ctm[3]), w, h };
    }
  }
  const vp1 = page.getViewport({ scale: 1 });
  if (!best || best.w < vp1.width * 0.25 || best.h < 60) return null;
  const vp = page.getViewport({ scale: 2 });
  const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
  await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  const [x1, y1, x2, y2] = vp.convertToViewportRectangle([best.x, best.y, best.x + best.w, best.y + best.h]);
  const r = { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };
  const out = document.createElement('canvas'); out.width = Math.round(r.w); out.height = Math.round(r.h);
  out.getContext('2d').drawImage(c, r.x, r.y, r.w, r.h, 0, 0, out.width, out.height);
  return out.toDataURL('image/jpeg', 0.86);
}

export async function parsePdf(buf, onProgress = () => {}) {
  onProgress(8, 'Lese-Werkzeug wird geladen …');
  const lib = await pdfLib();
  onProgress(20, 'PDF wird geöffnet …');
  const pdf = await lib.getDocument({ data: new Uint8Array(buf) }).promise;
  const pages = Math.min(pdf.numPages, 6);
  // Textstücke mit Position einsammeln, zu Zeilen-Segmenten zusammenfassen
  const segs = []; let image = null, pageW = 595;
  for (let p = 1; p <= pages; p++) {
    const page = await pdf.getPage(p);
    onProgress(25 + (p - 1) / pages * 55, `Seite ${p} von ${pages} wird gelesen …`);
    if (p === 1) { onProgress(28, 'Bild wird gesucht …'); pageW = page.getViewport({ scale: 1 }).width; image = await pdfImage(lib, page).catch(() => null); }
    const tc = await page.getTextContent();
    const items = tc.items.filter(it => it.str && it.str.trim()).map(it => ({ s: it.str, x: it.transform[4], y: it.transform[5], w: it.width, size: Math.abs(it.transform[3]) || it.height, font: it.fontName }));
    // Zu Zeilen bündeln: kleine Höhenunterschiede (z. B. Nummer vs. fetter Text) gelten als gleiche Zeile
    items.sort((a, b) => b.y - a.y);
    let lineY = null;
    items.forEach(it => { if (lineY === null || lineY - it.y > 2.5) lineY = it.y; it.line = lineY; });
    items.sort((a, b) => b.line - a.line || a.x - b.x);
    items.forEach(it => { it.y = it.line; });
    for (const it of items) {
      const last = segs[segs.length - 1];
      if (last && last.page === p && Math.abs(last.y - it.y) < 2.5 && it.x - (last.x2) < Math.max(14, it.size * 1.6) && it.x >= last.x2 - 2) {
        last.items.push(it); last.x2 = it.x + it.w;
      } else segs.push({ page: p, y: it.y, x: it.x, x2: it.x + it.w, size: it.size, items: [it] });
    }
  }
  onProgress(85, 'Zutaten und Schritte werden erkannt …');
  segs.forEach(s => { s.text = s.items.map((it, i) => (i && !/\s$/.test(s.items[i - 1].s) && !/^\s/.test(it.s) && it.x - (s.items[i - 1].x + s.items[i - 1].w) > it.size * 0.18 ? ' ' : '') + it.s).join('').replace(/\s+/g, ' ').trim(); });
  const all = segs.filter(s => s.text);
  if (!all.length) return { draft: { ...newRecipe(), found: false }, image, noText: true };

  const norm = t => t.toLowerCase().replace(/[^a-zäöüß]/g, '');
  const findIdx = re => all.findIndex(s => re.test(norm(s.text)));
  const iIng = findIdx(/^(zutaten|zutatenliste|ingredients|dasbrauchstdu|einkaufsliste)$/);
  const iSteps = findIdx(/^(zubereitung|anleitung|sogehts|instructions|method|directions|zubereitungsschritte)$/);
  const iTip = all.findIndex(s => /^(kleiner\s+)?tipp\b/i.test(s.text));
  const iNote = all.findIndex(s => /^hinweis\s*:/i.test(s.text));
  const iRem = all.findIndex(s => /^anmerkung(en)?\b/i.test(s.text));
  const ends = [iIng, iSteps, iTip, iNote, iRem].filter(i => i >= 0);
  const until = from => Math.min(...ends.filter(i => i > from), all.length);
  const r = { ...newRecipe(), found: iIng >= 0 || iSteps >= 0 };

  // Eckdaten: Beschriftung, darunter der Wert
  const FACTS = { portionen: 'servings', portion: 'servings', personen: 'servings', vorbereitung: 'prep', vorbereitungszeit: 'prep', kochzeit: 'cook', backzeit: 'cook', garzeit: 'cook', gesamt: 'total', gesamtzeit: 'total', arbeitszeit: 'prep' };
  const used = new Set();
  all.forEach((s, i) => {
    const k = FACTS[norm(s.text)]; if (!k || r[k]) return;
    const v = all.find((o, j) => j > i && o.page === s.page && Math.abs(o.x - s.x) < 12 && s.y - o.y > 2 && s.y - o.y < 30);
    if (v) { r[k] = v.text; used.add(i); used.add(all.indexOf(v)); }
    else { const m = s.text.match(/:\s*(.+)$/); if (m) { r[k] = m[1]; used.add(i); } }
  });

  // Kopf: Kategorie (kleine Großbuchstaben), Titel (größte Schrift), Beschreibung
  const headEnd = Math.min(...[iIng, iSteps, ...[...used]].filter(i => i >= 0), all.length);
  const head = all.slice(0, headEnd).filter((s, i) => !used.has(i) && s.page === 1);
  const maxSize = Math.max(...head.map(s => s.size), 0);
  const titleSegs = head.filter(s => s.size >= maxSize * 0.85);
  const ti = head.indexOf(titleSegs[0]);
  const cat = head.slice(0, Math.max(0, ti)).find(s => s.text === s.text.toUpperCase() && /[A-ZÄÖÜ]/.test(s.text));
  if (cat) r.category = cat.text.toLowerCase().replace(/(^|[\s·\-/])([a-zäöü])/g, (m, a, b) => a + b.toUpperCase());
  if (titleSegs.length) {
    r.title = titleSegs[0].text;
    if (titleSegs.length > 1) r.subtitle = titleSegs.slice(1).map(s => s.text).join(' ');
  }
  const intro = head.slice(ti + titleSegs.length).filter(s => s.size < maxSize * 0.85 && s !== cat);
  r.intro = joinLines(intro.map(s => s.text));

  // Zutaten: Spalten links/rechts getrennt lesen, Überschriften an der fetten Schrift erkennen
  if (iIng >= 0) {
    const part = all.slice(iIng + 1, until(iIng)).filter((s, k) => !used.has(iIng + 1 + k));
    const fontCount = {}; part.forEach(s => s.items.forEach(it => fontCount[it.font] = (fontCount[it.font] || 0) + it.s.length));
    const body = Object.entries(fontCount).sort((a, b) => b[1] - a[1])[0]?.[0];
    const xs = part.map(s => s.x); const minX = Math.min(...xs);
    const twoCols = part.some(s => s.x > minX + pageW * 0.25);
    const mid = minX + pageW * 0.25;
    const cols = twoCols ? [part.filter(s => s.x < mid), part.filter(s => s.x >= mid)] : [part];
    const groups = []; let cur = null;
    for (const col of cols) {
      col.sort((a, b) => a.page - b.page || b.y - a.y || a.x - b.x);
      // Menge und Zutat stehen oft in getrennten Spalten derselben Zeile; umbrochene Zeilen folgen dicht darunter
      const lines = [];
      for (const s of col) {
        const last = lines[lines.length - 1];
        if (last && last.page === s.page && Math.abs(last.y - s.y) < 2.5) { last.text += ' ' + s.text; last.items.push(...s.items); continue; }
        if (last && last.page === s.page && last.y - s.y < s.size * 1.55 && s.x > last.x + 5 && !/^\d/.test(s.text) && !last.head) { last.text += ' ' + s.text; last.y = s.y; continue; }
        lines.push({ ...s, items: [...s.items], head: s.items.every(it => it.font !== body) && Object.keys(fontCount).length > 1 && !/^\d/.test(s.text) });
      }
      for (const s of lines) {
        const isHead = (s.items.every(it => it.font !== body) && Object.keys(fontCount).length > 1 && !/^\d/.test(s.text)) || (/:$/.test(s.text) && !/^\d/.test(s.text));
        if (isHead) { cur = { name: s.text.replace(/:$/, ''), items: [] }; groups.push(cur); continue; }
        if (!cur) { cur = { name: '', items: [] }; groups.push(cur); }
        cur.items.push(s.text.replace(/^[•\-–*]\s*/, ''));
      }
      cur = null;
    }
    r.groups = groups.filter(g => g.items.length);
  }

  // Schritte: Nummern (01, 2., Schritt 3) beginnen einen neuen Schritt; fetter Anfang = Titel
  if (iSteps >= 0) {
    const part = all.slice(iSteps + 1, until(iSteps));
    const fontCount = {}; part.forEach(s => s.items.forEach(it => fontCount[it.font] = (fontCount[it.font] || 0) + it.s.length));
    const body = Object.entries(fontCount).sort((a, b) => b[1] - a[1])[0]?.[0];
    const steps = []; let cur = null;
    for (const s of part) {
      const num = s.text.match(/^(?:schritt\s*)?(\d{1,2})[.)]?(?:\s+(.*))?$/i);
      if (num && (s.items[0].s.trim().match(/^\d{1,2}[.)]?$/) || /^\d{1,2}[.)]\s/.test(s.text) || /^schritt/i.test(s.text))) {
        cur = { lead: [], text: [] }; steps.push(cur);
        const rest = s.items.slice(/^\d{1,2}[.)]?$/.test(s.items[0].s.trim()) ? 1 : 0);
        if (!rest.length && num[2]) cur.text.push(num[2]);
        rest.forEach(it => addPiece(cur, it, body, /^\d{1,2}[.)]?\s*/));
        continue;
      }
      if (!cur) { cur = { lead: [], text: [] }; steps.push(cur); }
      s.items.forEach(it => addPiece(cur, it, body));
    }
    r.steps = steps.map(st => {
      const text = joinLines(st.text); let title = joinLines(st.lead).replace(/[.:]\s*$/, '');
      if (!title && !st.lead.length) { const m = text.match(/^([^.!?]{3,60}[.!?])\s+(.{20,})$/); if (m && m[1].split(' ').length <= 7) return { title: m[1].replace(/[.]$/, ''), text: m[2] }; }
      return { title, text };
    }).filter(st => st.text || st.title).map(st => st.text ? st : { title: '', text: st.title });
  }
  if (iTip >= 0) r.tip = joinLines(all.slice(iTip, until(iTip)).map(s => s.text)).replace(/^(kleiner\s+)?tipp\s*[·:\-–]?\s*/i, '');
  if (iNote >= 0) r.note = joinLines(all.slice(iNote, until(iNote)).map(s => s.text));
  if (iRem >= 0) r.remark = joinLines(all.slice(iRem, until(iRem)).map(s => s.text)).replace(/^anmerkung(en)?\s*[·:\-–]?\s*/i, '');
  if (r.steps.length) { const sp = splitRemarks(r.steps); r.steps = sp.steps; if (sp.remark) r.remark = [r.remark, sp.remark].filter(Boolean).join(' '); }
  return { draft: r, image };
}
function addPiece(cur, it, body, strip) {
  let s = it.s; if (strip) s = s.replace(strip, '');
  if (!s.trim()) return;
  if (it.font !== body && !cur.text.length) cur.lead.push(s); else cur.text.push(s);
}
// Zeilen zu Fließtext verbinden (Silbentrennung am Zeilenende auflösen)
function joinLines(parts) {
  return parts.reduce((acc, p) => {
    p = String(p).trim(); if (!p) return acc;
    if (!acc) return p;
    if (/[a-zäöüß]-$/.test(acc) && /^[a-zäöüß]/.test(p)) return acc.slice(0, -1) + p;
    return /\s$/.test(acc) ? acc + p : `${acc} ${p}`;
  }, '').replace(/\s+([,.;:!?])/g, '$1').trim();
}

// ---------- Zutaten: Menge, Einheit, Name ----------
const FRAC = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };
const NUM = String.raw`(?:\d+\s+\d+\/\d+|\d+\s*[½¼¾⅓⅔⅛]|\d+\/\d+|[½¼¾⅓⅔⅛]|\d+(?:[.,]\d+)?)`;
const AMOUNT_RE = new RegExp(String.raw`^(ca\.?\s*|etwa\s+|circa\s+)?(${NUM}(?:\s*(?:-|–|bis)\s*${NUM})?)\s*`, 'i');
const UNITS = ['kg', 'g', 'mg', 'l', 'ml', 'cl', 'dl', 'EL', 'TL', 'Msp.', 'Msp', 'Prise', 'Prisen', 'Pck.', 'Päckchen', 'Pkt.', 'Packung', 'Packungen', 'Becher', 'Bund', 'Dose', 'Dosen', 'Glas', 'Gläser', 'Stück', 'Stk.', 'Scheibe', 'Scheiben', 'Zehe', 'Zehen', 'Tasse', 'Tassen', 'Handvoll', 'Spritzer', 'Schuss', 'Tropfen', 'Blatt', 'Blätter', 'Zweig', 'Zweige', 'Stange', 'Stangen', 'Knolle', 'Knollen', 'Kopf', 'Köpfe', 'Würfel', 'Liter', 'Gramm', 'Kilogramm', 'Milliliter', 'Esslöffel', 'Teelöffel', 'Tbsp', 'tbsp', 'tsp', 'cup', 'cups', 'oz', 'lb', 'cm'];
const UNIT_RE = new RegExp(String.raw`^(${UNITS.map(u => u.replace('.', '\\.')).join('|')})(?=$|[\s,.(])\.?\s*`);
const num = s => { s = s.trim(); let m;
  if ((m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/))) return +m[1] + m[2] / m[3];
  if ((m = s.match(/^(\d+)\s*([½¼¾⅓⅔⅛])$/))) return +m[1] + FRAC[m[2]];
  if ((m = s.match(/^(\d+)\/(\d+)$/))) return m[1] / m[2];
  if (FRAC[s] != null) return FRAC[s];
  return parseFloat(s.replace(',', '.')); };

// "500 g mehligkochende Kartoffeln" → { amount: '500', unit: 'g', name: 'mehligkochende Kartoffeln', qty: [500] }
export function splitIngredient(line) {
  let s = String(line || '').trim(), prefix = '';
  const m = s.match(AMOUNT_RE);
  if (!m) return { amount: '', unit: '', name: s, qty: null };
  prefix = m[1] ? 'ca. ' : '';
  const amount = m[2].replace(/\s*(?:-|bis)\s*/g, '–').replace(/\s*–\s*/g, '–');
  s = s.slice(m[0].length);
  const u = s.match(UNIT_RE);
  const unit = u ? u[1] : '';
  if (u) s = s.slice(u[0].length).replace(/^\((n|en|e|s|er)\)\.?\s*/, ''); // „Prise(n) Salz“ → „Salz“
  // Mengenangabe ohne Zutat (z. B. "2026") nicht zerlegen
  if (!s.trim() && !unit) return { amount: '', unit: '', name: String(line).trim(), qty: null };
  const qty = amount.split('–').map(num);
  return { prefix, amount, unit, name: s.trim(), qty: qty.every(Number.isFinite) ? qty : null };
}

const UNIT_UP = { g: ['kg', 1000], ml: ['l', 1000] };
const UNIT_DOWN = { kg: ['g', 1000], l: ['ml', 1000] };
function fmtQty(v, unit) {
  if (['g', 'ml', 'mg'].includes(unit)) { const step = v >= 100 ? 10 : v >= 20 ? 5 : 1; return String(Math.max(step, Math.round(v / step) * step)); }
  if (['kg', 'l'].includes(unit)) return String(Math.round(v * 100) / 100).replace('.', ',');
  // sonst als Bruch (½, ¼, ¾, ⅓, ⅔)
  const whole = Math.floor(v + 0.04), rest = v - whole;
  const opts = [[0, ''], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [1, '']];
  const [fv, fc] = opts.reduce((a, b) => Math.abs(b[0] - rest) < Math.abs(a[0] - rest) ? b : a);
  const w = whole + (fv === 1 ? 1 : 0);
  if (v >= 10) return String(Math.round(v));
  return w ? `${w}${fc ? ` ${fc}` : ''}` : (fc || '¼');
}
// Zutat auf eine andere Portionenzahl umrechnen
export function scaleIngredient(line, factor) {
  const p = typeof line === 'string' ? splitIngredient(line) : line;
  if (!p.qty || factor === 1) return { ...p, amount: p.amount ? p.prefix + p.amount : '' };
  let unit = p.unit, vals = p.qty.map(q => q * factor);
  if (UNIT_UP[unit] && vals[0] >= UNIT_UP[unit][1]) { vals = vals.map(v => v / UNIT_UP[unit][1]); unit = UNIT_UP[unit][0]; }
  else if (UNIT_DOWN[unit] && vals[vals.length - 1] < 1) { vals = vals.map(v => v * UNIT_DOWN[unit][1]); unit = UNIT_DOWN[unit][0]; }
  const one = vals[vals.length - 1] <= 1;
  unit = one ? (SINGULAR[unit] || unit) : (PLURAL[unit] || unit);
  return { ...p, unit, amount: p.prefix + vals.map(v => fmtQty(v, unit)).join('–') };
}
// ---------- Mengen im Schritttext (Kochmodus) ----------
// Sucht die Zutaten im Text eines Schritts und hängt die (umgerechnete) Menge an,
// z. B. „Die Zwiebeln [2] würfeln“. Läuft beim Anzeigen, gilt also für alle vorhandenen Rezepte.
const SKIP_WORDS = new Set('rot rote roter rotes grün grüne grüner gelb gelbe weiß weiße weißer schwarz schwarze frisch frische frischer frisches groß große großer klein kleine kleiner mittelgroß mittelgroße fein feine grob grobe getrocknet getrocknete gemahlen gemahlener gemahlene gehackt gehackte tk bio etwas evtl optional nach belieben geschmack zum bestreuen servieren garnieren braten type stück stk'.split(' '));
const STEP_ESC = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WORD_RE = /[A-Za-zÄÖÜäöüß]+/g;
function stemWord(w) {
  let s = w.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
  if (s.length < 4) return s; // „ein“ ist kein „Ei“
  const m = s.match(/^(.+?)(ern|en|er|n|e|s)$/);
  if (m && m[1].length >= 2) s = m[1];
  return s;
}
// Stichwörter einer Zutat: Hauptwort zuerst (im Deutschen meist das letzte), Beiwörter weg
function ingredientKeys(name) {
  const clean = String(name).replace(/\([^)]*\)/g, ' ').split(/[,;]| oder | und /)[0];
  const words = (clean.match(WORD_RE) || []).filter(w => w.length >= 2 && !SKIP_WORDS.has(w.toLowerCase()));
  const nouns = words.filter((w, i) => /^[A-ZÄÖÜ]/.test(w) && !(i < words.length - 1 && /(e|er|es|en)$/.test(w) && /^[A-ZÄÖÜ]/.test(words[i + 1]) && i === 0));
  return [...(nouns.length ? nouns : words)].reverse().map(stemWord).filter(k => k.length >= 2);
}
// Teiltreffer: „Knoblauch“ im Text passt zu „Knoblauchzehen“ (vorne), „Stärke“ zu „Speisestärke“ (hinten).
// Teiltreffer zählen nur, wenn das Wort nicht schon exakt zu einer anderen Zutat gehört („Zucker“ ≠ „Vanillezucker“).
const keyHits = (key, word, loose) => key === word || (loose && word.length >= 4 && key.length - word.length <= 6 && key.length > word.length &&
  (key.startsWith(word) || (key.length - word.length >= 3 && key.endsWith(word))));
// Gruppe aus der Überschrift: „Biskuitteig“, „Pudding“, „Creme“; „Außerdem“ & Co. sind keine Bestandteile
const GENERIC_GROUP = /^(außerdem|ausserdem|sonstiges|zusätzlich|extra|zum (servieren|garnieren|bestreuen|dekorieren)|deko|dekoration|optional)/i;
const groupKeys = g => GENERIC_GROUP.test(g?.name || '') ? [] : ingredientKeys(g?.name || '').concat((String(g?.name || '').match(WORD_RE) || []).map(stemWord)).filter((k, i, a) => k.length >= 3 && a.indexOf(k) === i);
const tokensOf = src => [...String(src || '').matchAll(WORD_RE)].map(m => ({ i: m.index, end: m.index + m[0].length, stem: stemWord(m[0]), next: src[m.index + m[0].length] || '' }));
// Zu welchem Bestandteil gehört jeder Schritt? Erwähnung („Für den Biskuit …“) – sonst wie der Schritt davor.
export function stepGroups(steps, groups) {
  const keys = (groups || []).map(groupKeys);
  if (keys.filter(k => k.length).length < 2) return (steps || []).map(() => -1);
  let cur = -1;
  return (steps || []).map(s => {
    const toks = tokensOf(`${s.title || ''} ${s.text || ''}`);
    let best = -1, at = Infinity;
    keys.forEach((ks, gi) => ks.forEach(k => { const t = toks.findIndex(x => keyHits(k, x.stem, true)); if (t >= 0 && t < at) { at = t; best = gi; } }));
    if (best >= 0) cur = best;
    return cur;
  });
}
export function stepWithAmounts(text, groups, factor = 1, ctx = -1) {
  const src = String(text || '');
  const toks = tokensOf(src);
  const named = (groups || []).filter(g => g.name).length > 1;
  const ingr = (groups || []).flatMap((g, gi) => (g.items || []).map(line => {
    const p = scaleIngredient(line, factor);
    return { gi, group: g.name || '', generic: !groupKeys(g).length, amt: [p.amount, p.unit].filter(Boolean).join(' '), keys: ingredientKeys(p.name) };
  })).filter(x => x.keys.length);
  const pick = (x, loose, taken) => {
    for (const k of x.keys) { const h = toks.findIndex((t, ti) => !taken.has(ti) && keyHits(k, t.stem, loose)); if (h >= 0) return h; }
    return -1;
  };
  const at = new Map(); // Token-Index → passende Zutaten
  // Wörter, die exakt eine Zutat sind („Äpfel“), bekommen nie eine andere per Teiltreffer („Apfelsaft“)
  const allKeys = new Set(ingr.flatMap(x => x.keys));
  const exact = new Set(toks.map((t, ti) => allKeys.has(t.stem) ? ti : -1).filter(ti => ti >= 0));
  for (const x of ingr) { const h = pick(x, false, new Set()); if (h >= 0) { (at.get(h) || at.set(h, []).get(h)).push(x); x.done = true; } }
  for (const x of ingr) { if (x.done) continue; const h = pick(x, true, exact); if (h >= 0) (at.get(h) || at.set(h, []).get(h)).push(x); }
  const marks = [];
  for (const [h, cands] of at) {
    // „Apfel-“ in „Apfel- und Birnenstücke“ oder Menge steht schon davor („200 g Mehl“) → nichts ergänzen
    if (toks[h].next === '-' || /\d\s*[A-Za-zäöü.]*\s*$/.test(src.slice(Math.max(0, toks[h].i - 12), toks[h].i))) continue;
    let use = cands;
    // Dieselbe Zutat in mehreren Bestandteilen: die des aktuellen Schritts nehmen
    if (new Set(cands.map(c => c.gi)).size > 1) {
      const inCtx = cands.filter(c => c.gi === ctx);
      const generic = cands.filter(c => c.generic);
      use = inCtx.length ? inCtx : generic.length ? generic : cands;
    }
    use = use.filter(c => c.amt);
    if (!use.length) continue;
    const label = new Set(use.map(c => c.gi)).size > 1 && named;
    const txt = [...new Set(use.map(c => label && c.group ? `${c.amt} ${c.group}` : c.amt))].join(label ? ' · ' : ' + ');
    marks.push([h, txt]);
  }
  let out = '', pos = 0;
  marks.sort((a, b) => a[0] - b[0]).forEach(([h, txt]) => {
    out += STEP_ESC(src.slice(pos, toks[h].end)) + ` <span class="cook-amt">${STEP_ESC(txt)}</span>`;
    pos = toks[h].end;
  });
  return out + STEP_ESC(src.slice(pos));
}

const PLURAL = { Zehe:'Zehen', Scheibe: 'Scheiben', Dose: 'Dosen', Prise: 'Prisen', Tasse: 'Tassen', Stange: 'Stangen', Zweig: 'Zweige', Packung: 'Packungen', Knolle: 'Knollen', Glas: 'Gläser', Blatt: 'Blätter', Kopf: 'Köpfe' };
const SINGULAR = Object.fromEntries(Object.entries(PLURAL).map(([a, b]) => [b, a]));
// Grundportionen aus "3–4" bzw. "4 Portionen"
export const baseServings = s => { const m = String(s || '').match(/\d+(?:[.,]\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : null; };

// ---------- Anmerkungen aus Schritten herauslösen ----------
// Viele Seiten hängen eine "Anmerkung:" oder einen "Tipp:" an den letzten Schritt. Die gehört nicht zur Anleitung.
const REMARK_RE = /(?:^|\s)((?:anmerkung|anmerkungen|hinweis|hinweise|mein tipp|unser tipp|tipp|tip|info|variante|variation|varianten|notiz|note|notes|ps|p\.s\.)\s*:)\s*/i;
export function splitRemarks(steps) {
  const out = [], remarks = [];
  for (const s of steps || []) {
    const m = s.text.match(REMARK_RE);
    if (!m) { out.push(s); continue; }
    const before = s.text.slice(0, m.index).trim(), after = s.text.slice(m.index + m[0].length).trim();
    const label = m[1].replace(/\s*:$/, '');
    if (after) remarks.push(/^anmerkung/i.test(label) ? after : `${label.charAt(0).toUpperCase() + label.slice(1)}: ${after}`);
    if (before) out.push({ ...s, text: before }); // bestand der Schritt nur aus der Anmerkung, entfällt er
  }
  return { steps: out, remark: remarks.join(' ') };
}
// Für ältere Rezepte: Anmerkung nachträglich herauslösen (ohne zu speichern)
export function normalizeRecipe(r) {
  if (!r || r.kind === 'pdf' || !(r.steps || []).length) return r;
  const { steps, remark } = splitRemarks(r.steps);
  if (!remark) return r;
  return { ...r, steps, remark: [r.remark, remark].filter(Boolean).join(' ') };
}

// ---------- Filter: Zeit, Ernährung, Unverträglichkeiten ----------
// Minuten aus Angaben wie "ca. 70 Min.", "1 Std. 15 Min.", "1,5 h", "PT1H15M"
export function parseMinutes(s) {
  if (!s) return null;
  s = String(s).toLowerCase().replace(',', '.');
  const iso = s.match(/^pt(?:(\d+)h)?(?:(\d+)m)?/);
  if (iso && (iso[1] || iso[2])) return (+iso[1] || 0) * 60 + (+iso[2] || 0);
  let m = 0, hit = false;
  const h = s.match(/(\d+(?:\.\d+)?)\s*(?:std|stunde|h\b)/); if (h) { m += parseFloat(h[1]) * 60; hit = true; }
  const mi = s.match(/(\d+)\s*(?:min|m\b)/); if (mi) { m += +mi[1]; hit = true; }
  if (!hit) { const n = s.match(/\d+/); if (n) return +n[0]; }
  return hit ? Math.round(m) : null;
}
export function recipeMinutes(r) {
  const t = parseMinutes(r.total);
  if (t) return t;
  const p = parseMinutes(r.prep) || 0, c = parseMinutes(r.cook) || 0;
  return p + c || null;
}
const words = r => ' ' + [r.title, r.subtitle, ...(r.groups || []).flatMap(g => g.items)].join(' ').toLowerCase().replace(/[^a-zäöüß]+/g, ' ') + ' ';
const MEAT = /(fleisch|\bhack\b|hackbällchen|\brind|schwein|\bkalb|\blamm|hähnchen|haehnchen|\bhuhn|hühner|\bpute|truthahn|\bente\b|entenbrust|\bgans\b|\bwild\b|\breh\b|hirsch|speck|schinken|salami|chorizo|wurst|würst|bacon|pancetta|prosciutto|\bmett|leber\b|kassler|frikadell|gyros|steak|schnitzel|geflügel|wiener)/;
const FISH = /(fisch|lachs|thunfisch|forelle|kabeljau|dorsch|seelachs|hering|sardell|sardine|makrele|garnele|shrimp|krabbe|scampi|muschel|tintenfisch|calamar|pulpo|scholle|zander|matjes|anchov)/;
const DAIRY_EGG = /(milch|sahne|butter|käse|kaese|quark|joghurt|jogurt|schmand|crème|creme fraiche|mascarpone|mozzarella|parmesan|feta|ricotta|frischkäse|\bei\b|eier|eigelb|eiweiß|honig|gelatine|ghee|buttermilch|kefir)/;
const VEG_FREE = /(hafermilch|sojamilch|mandelmilch|kokosmilch|reismilch|haferdrink|sojadrink|hafersahne|sojasahne|kokossahne|erdnussbutter|mandelbutter|vegane[rsnm]? \S+|pflanzlich\S* \S+|margarine)/g;
export const DIETS = { vegan: 'Vegan', vegetarisch: 'Vegetarisch', fisch: 'Mit Fisch', fleisch: 'Mit Fleisch' };
// Ernährung: selbst gesetzt oder aus den Zutaten geschätzt
export function recipeDiet(r) {
  if (r.diet && DIETS[r.diet]) return r.diet;
  if (!(r.groups || []).length) return null;
  const w = words(r);
  if (MEAT.test(w)) return 'fleisch';
  if (FISH.test(w)) return 'fisch';
  if (DAIRY_EGG.test(w.replace(VEG_FREE, ' '))) return 'vegetarisch';
  return 'vegan';
}
// "Ohne …": aus den Zutaten berechnet
export const AVOID = {
  zwiebel: { label: 'ohne Zwiebeln', re: /(zwiebel|schalotte|lauchzwiebel|frühlingszwiebel|fruehlingszwiebel|\blauch\b|porree)/ },
  knoblauch: { label: 'ohne Knoblauch', re: /(knoblauch|knofi|bärlauch)/ },
  nuss: { label: 'ohne Nüsse', re: /(nuss|nüsse|mandel|haselnu|walnu|cashew|pistazie|pinienkern|erdnuss|pekan|macadamia|nougat|marzipan)/, ok: /muskatnu(ss|ß)|kokosnu(ss|ß)|kokosmilch/g },
  pilz: { label: 'ohne Pilze', re: /(pilz|champignon|pfifferling|steinpilz|shiitake|kräuterseitling|austernpilz|morchel|trüffel)/ },
  milch: { label: 'ohne Milchprodukte', re: /(milch|sahne|butter|käse|kaese|quark|joghurt|jogurt|schmand|crème|creme fraiche|mascarpone|mozzarella|parmesan|feta|ricotta|frischkäse|buttermilch|kefir|ghee)/, ok: VEG_FREE },
  scharf: { label: 'nicht scharf', re: /(chili|cayenne|jalape|sambal|sriracha|harissa|tabasco|peperoncino|scharf)/ },
};
export function recipeHas(r, key) {
  const a = AVOID[key]; let w = words(r);
  if (a.ok) w = w.replace(a.ok, ' ');
  return a.re.test(w);
}
// Favoriten pro Person (früher: ein gemeinsamer Stern → gilt als Favorit der Person, die es angelegt hat)
export const favList = r => r.favBy || (r.fav && r.owner ? [r.owner] : []);

// ---------- Text-Formate im Bearbeiten-Formular ----------
// Zutaten: Gruppen-Überschriften enden mit ":", z. B. "Für den Stampf:"
export const groupsToText = groups => (groups || []).map(g => `${g.name ? `${g.name}:\n` : ''}${g.items.join('\n')}`).join('\n\n');
export function textToGroups(text) {
  const groups = []; let cur = null;
  for (const raw of String(text || '').split('\n')) {
    const l = raw.trim(); if (!l) continue;
    if (/:$/.test(l) && !/^\d/.test(l) && l.length <= 60) { cur = { name: l.slice(0, -1).trim(), items: [] }; groups.push(cur); continue; }
    if (!cur) { cur = { name: '', items: [] }; groups.push(cur); }
    cur.items.push(l.replace(/^[-•*]\s*/, ''));
  }
  return groups.filter(g => g.items.length || g.name);
}
// Schritte: ein Schritt pro Zeile, optional "Kurzer Titel: Beschreibung"
export const stepsToText = steps => (steps || []).map(s => s.title ? `${s.title}: ${s.text}` : s.text).join('\n');
export function textToSteps(text) {
  return String(text || '').split('\n').map(l => l.trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean).map(l => {
    const m = l.match(/^([^:]{2,50}):\s+(.+)$/);
    return m && !/\d\s*$/.test(m[1]) ? { title: m[1].trim(), text: m[2].trim() } : { title: '', text: l };
  });
}

// ---------- Bilder ----------
const loadImg = src => new Promise((ok, fail) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = fail; i.src = src; });
// Verkleinert ein Bild (z. B. vor dem Hochladen) und liefert ein JPEG-Blob
export async function shrinkImage(src, max = 1400) {
  const img = await loadImg(src);
  const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85));
}
// Schneidet ein Bild mittig auf ein Seitenverhältnis zu (für das PDF)
async function cropImage(src, aspect) {
  const img = await loadImg(src);
  let w = img.naturalWidth, h = w / aspect;
  if (h > img.naturalHeight) { h = img.naturalHeight; w = h * aspect; }
  const c = document.createElement('canvas'); c.width = Math.min(1400, Math.round(w)); c.height = Math.round(c.width / aspect);
  c.getContext('2d').drawImage(img, (img.naturalWidth - w) / 2, (img.naturalHeight - h) / 2, w, h, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}

// ---------- PDF im einheitlichen Rezeptlayout ----------
const C = { cat: [122, 139, 111], title: [36, 49, 43], text: [60, 60, 58], muted: [120, 120, 116], box: [239, 238, 232], light: [247, 246, 242], num: [210, 122, 58], amount: [92, 108, 82] };
// Standardschriften im PDF kennen nur westeuropäische Zeichen
const PDF_MAP = { '⅓': '1/3', '⅔': '2/3', '⅛': '1/8', '−': '-', '‑': '-', '\u2009': ' ', '\u202f': ' ', '×': 'x' };
const WINANSI = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const pdfText = s => String(s ?? '').replace(/[⅓⅔⅛−‑\u2009\u202f×]/g, c => PDF_MAP[c]).split('').filter(c => c.charCodeAt(0) <= 255 || WINANSI.includes(c)).join('');

// servings: gewünschte Portionen (Portionsrechner); Mengen werden passend umgerechnet
export async function buildRecipePdf(r, imageSrc, servings = null) {
  r = normalizeRecipe(r);
  const base = baseServings(r.servings);
  const factor = servings && base ? servings / base : 1;
  const { jsPDF } = await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const L = 22, W = 166, PAGE_B = 280;
  let y = 24;
  const color = c => doc.setTextColor(...c);
  const font = (size, bold) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); };
  const lh = size => size * 0.42;
  const ensure = h => { if (y + h > PAGE_B) { doc.addPage(); y = 22; } };
  const para = (text, size, bold, c, x = L, w = W, gap = 1.15) => {
    font(size, bold); color(c);
    const lines = doc.splitTextToSize(pdfText(text), w);
    lines.forEach(l => { ensure(lh(size) * gap); doc.text(l, x, y); y += lh(size) * gap; });
  };
  // Absatz mit fettem Anfang ("Zwiebeln karamellisieren. Öl erhitzen …")
  const rich = (lead, text, size, c, x, w, leadColor = c) => {
    const words = [...(lead ? pdfText(lead).split(/\s+/).map(t => ({ t, b: true })) : []), ...pdfText(text).split(/\s+/).filter(Boolean).map(t => ({ t, b: false }))];
    const lines = []; let line = [], lw = 0;
    const width = wd => { font(size, wd.b); return doc.getTextWidth(wd.t); };
    font(size, false); const space = doc.getTextWidth(' ');
    for (const wd of words) {
      const ww = width(wd);
      if (line.length && lw + space + ww > w) { lines.push(line); line = []; lw = 0; }
      lw += (line.length ? space : 0) + ww; line.push({ ...wd, ww });
    }
    if (line.length) lines.push(line);
    lines.forEach(ln => {
      ensure(lh(size) * 1.35);
      let cx = x;
      ln.forEach(wd => { font(size, wd.b); color(wd.b ? leadColor : c); doc.text(wd.t, cx, y); cx += wd.ww + space; });
      y += lh(size) * 1.35;
    });
  };

  // Kopf
  if (r.category) { font(8, true); color(C.cat); doc.text(pdfText(r.category.toUpperCase()), L, y); y += 9; }
  font(22, true); color(C.title);
  [r.title, r.subtitle].filter(Boolean).forEach(t => doc.splitTextToSize(pdfText(t), W).forEach(l => { doc.text(l, L, y); y += 9.2; }));
  y += 0.5;
  if (r.intro) { para(r.intro, 10, false, C.muted, L, W, 1.4); }
  y += 4;

  // Bild
  if (imageSrc) {
    try {
      const iw = W - 4, ih = Math.round(iw * 0.47);
      const data = await cropImage(imageSrc, iw / ih);
      ensure(ih + 4);
      doc.addImage(data, 'JPEG', L + 2, y, iw, ih);
      y += ih + 4;
    } catch { /* ohne Bild weiter */ }
  }

  // Eckdaten
  const facts = [['Portionen', factor !== 1 ? String(servings) : r.servings], ['Vorbereitung', r.prep], ['Kochzeit', r.cook], ['Gesamt', r.total]].filter(f => f[1]);
  if (facts.length) {
    ensure(18);
    const cw = (W - 4) / facts.length;
    facts.forEach(([k, v], i) => {
      const x = L + 2 + i * cw;
      doc.setFillColor(...C.box); doc.rect(x, y, cw - (i < facts.length - 1 ? 0.6 : 0), 15, 'F');
      font(8.5, true); color(C.title); doc.text(k.toUpperCase(), x + 4, y + 6);
      font(9.5, false); color(C.text); doc.text(pdfText(v), x + 4, y + 11.2);
    });
    y += 26;
  }

  // Zutaten in zwei Spalten, Menge + Einheit in eigener Spalte
  const groups = (r.groups || []).filter(g => g.items.length || g.name)
    .map(g => ({ name: g.name, items: g.items.map(it => scaleIngredient(it, factor)) }));
  if (groups.length) {
    ensure(20);
    font(13, true); color(C.title); doc.text('Zutaten', L, y); y += 6;
    const colW = (W - 4) / 2 - 8, rowH = 6.2, wrapH = 4.4;
    font(9.5, false);
    const amtTxt = it => pdfText([it.amount, it.unit].filter(Boolean).join(' '));
    const amtW = Math.min(26, Math.max(12, ...groups.flatMap(g => g.items.map(it => doc.getTextWidth(amtTxt(it)) + 3))));
    const lines = it => { font(9.5, false); return doc.splitTextToSize(pdfText(it.name), colW - amtW); };
    const itemH = it => rowH + (lines(it).length - 1) * wrapH;
    const heightOf = g => (g.name ? rowH + 0.6 : 0) + g.items.reduce((a, it) => a + itemH(it), 0) + 2;
    // Gruppen so auf zwei Spalten verteilen, dass beide etwa gleich hoch sind
    const total = groups.reduce((a, g) => a + heightOf(g), 0);
    const cols = [[], []]; let acc = 0;
    let right = false;
    groups.forEach(g => { const h = heightOf(g); if (cols[0].length && acc + h / 2 > total / 2) right = true; (right ? cols[1] : cols[0]).push(g); acc += h; });
    if (groups.length === 1 && groups[0].items.length > 6) {
      const g = groups[0], half = Math.ceil(g.items.length / 2);
      cols[0] = [{ name: g.name, items: g.items.slice(0, half) }]; cols[1] = [{ name: '', items: g.items.slice(half) }];
    }
    const boxH = Math.max(...cols.map(c => c.reduce((a, g) => a + heightOf(g), 0))) + 8;
    ensure(boxH);
    doc.setFillColor(...C.light); doc.rect(L + 2, y, W - 4, boxH, 'F');
    const top = y + 8;
    cols.forEach((col, ci) => {
      let cy = top; const x = L + 8 + ci * ((W - 4) / 2);
      col.forEach(g => {
        if (g.name) { font(9.5, true); color(C.title); doc.text(pdfText(g.name), x, cy); cy += rowH + 0.6; }
        g.items.forEach(it => {
          const hasAmt = it.amount || it.unit;
          if (hasAmt) { font(9.5, false); color(C.amount); doc.text(amtTxt(it), x, cy); }
          font(9.5, false); color(C.text);
          lines(it).forEach((l, li) => { doc.text(l, x + amtW, cy + li * wrapH); });
          cy += itemH(it);
        });
        cy += 2;
      });
    });
    y += boxH + 8;
  }
  // Zubereitung (wie im Vorbild auf einer neuen Seite)
  if ((r.steps || []).length) {
    doc.addPage(); y = 24;
    font(13, true); color(C.title); doc.text('Zubereitung', L, y); y += 9;
    r.steps.forEach((s, i) => {
      ensure(12);
      font(9.5, true); color(C.num); doc.text(String(i + 1).padStart(2, '0'), L + 2, y);
      const lead = s.title ? (/[.!?:]$/.test(s.title) ? s.title : `${s.title}.`) : '';
      rich(lead, s.text, 9.5, C.text, L + 14, W - 16, C.title);
      y += 3;
    });
  }
  if (r.tip) {
    font(8.5, false);
    const lines = doc.splitTextToSize(pdfText(`Kleiner Tipp · ${r.tip}`), W - 12);
    const h = lines.length * lh(8.5) * 1.35 + 8;
    y += 2; ensure(h);
    doc.setFillColor(...C.box); doc.rect(L + 2, y, W - 4, h, 'F');
    const y0 = y; y += 6.5;
    rich('Kleiner Tipp ·', r.tip, 8.5, C.muted, L + 7, W - 14, C.muted);
    y = y0 + h + 4;
  }
  if (r.remark) {
    font(8.5, false);
    const lines = doc.splitTextToSize(pdfText(`Anmerkung · ${r.remark}`), W - 12);
    const h = lines.length * lh(8.5) * 1.35 + 8;
    y += 2; ensure(h);
    doc.setDrawColor(...C.box); doc.setLineWidth(0.5); doc.rect(L + 2, y, W - 4, h, 'S');
    const y0 = y; y += 6.5;
    rich('Anmerkung ·', r.remark, 8.5, C.muted, L + 7, W - 14, C.title);
    y = y0 + h + 4;
  }
  if (r.note) { y += 1; para(r.note, 8, false, C.muted, L, W, 1.35); }
  return doc.output('blob');
}

export const pdfFileName = r => `${(r.title || 'Rezept').replace(/[^\wäöüÄÖÜß -]+/g, '').trim().replace(/\s+/g, '_').slice(0, 60) || 'Rezept'}.pdf`;

// ---------- Rezept aus Fotos/Screenshots (Texterkennung im Browser) ----------
// Tesseract.js liest den Text direkt auf dem Gerät – das Bild wird nirgends hochgeladen.
// Beim ersten Mal lädt der Browser das Lese-Werkzeug und die deutsche Sprachdatei (einige MB) und merkt sie sich.
const TESS = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js';
async function imageToCanvas(file, max = 2200) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('Bild konnte nicht geöffnet werden')); i.src = url; });
    const f = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
// Liefert Zeilen { text, h (Schrifthöhe), p (Absatz-Nr.) } aller Bilder in Reihenfolge
export async function ocrImages(files, onProgress = () => {}) {
  onProgress(4, 'Lese-Werkzeug wird geladen …');
  const mod = await import(TESS); const T = mod.default || mod;
  let cur = 0;
  const worker = await T.createWorker('deu', 1, { logger: m => {
    if (m.status === 'recognizing text') onProgress(30 + (cur + m.progress) / files.length * 62, files.length > 1 ? `Bild ${cur + 1} von ${files.length} wird gelesen …` : 'Text wird erkannt …');
    else if (/load|initializ/i.test(m.status || '')) onProgress(Math.min(28, 6 + (m.progress || 0) * 22), 'Sprachdaten werden geladen …');
  } });
  const lines = []; let para = 0;
  try {
    for (cur = 0; cur < files.length; cur++) {
      const canvas = await imageToCanvas(files[cur]);
      const { data } = await worker.recognize(canvas);
      for (const p of data.paragraphs || []) {
        para++;
        for (const l of p.lines || []) lines.push({ text: l.text.replace(/\s+/g, ' ').trim(), h: l.bbox ? l.bbox.y1 - l.bbox.y0 : 0, p: para, conf: l.confidence });
      }
      para += 100; // neues Bild = neuer Abschnitt
    }
  } finally { await worker.terminate(); }
  return lines.filter(l => l.text);
}
// Erkannte Textzeilen in ein Rezept umwandeln (Überschriften „Zutaten“ / „Zubereitung“, sonst nach Mustern)
export function parseRecipeText(input) {
  const lines = input.map(l => typeof l === 'string' ? { text: l, h: 0, p: 0 } : l)
    .map(l => ({ ...l, text: String(l.text).replace(/[|]/g, 'l').replace(/\s+/g, ' ').trim() }))
    .filter(l => l.text && /[A-Za-zÄÖÜäöüß0-9½¼¾]/.test(l.text) && !(l.conf != null && l.conf < 35 && l.text.length < 4));
  const norm = t => t.toLowerCase().replace(/[^a-zäöüß0-9]/g, '');
  const isIngHead = l => l.text.length <= 40 && /^(zutaten|zutatenliste|ingredients|dasbrauchstdu|dubrauchst|einkaufsliste)/.test(norm(l.text));
  const isStepHead = l => l.text.length <= 40 && /^(zubereitung|anleitung|sogehts|sogeht|instructions|method|directions|arbeitsschritte|zubereitungsschritte)/.test(norm(l.text)) && !/\d+\s*(min|std)/i.test(l.text);
  const r = { ...newRecipe() };
  // Eckdaten aus einzelnen Zeilen
  for (const l of lines) {
    const t = l.text;
    let m;
    if (!r.servings && (m = t.match(/(\d+(?:\s*[-–]\s*\d+)?)\s*(portionen|portion|personen|person|stück|stuck)\b/i))) r.servings = `${m[1]} ${m[2]}`;
    if (!r.prep && (m = t.match(/(?:vorbereitung|arbeitszeit|zubereitungszeit|zubereitung)\s*:?\s*(ca\.?\s*)?(\d+[^,;|]*?(?:min|std|h)\.?)/i))) r.prep = (m[1] || '') + m[2];
    if (!r.cook && (m = t.match(/(?:koch|back|gar|ruhe)zeit\s*:?\s*(ca\.?\s*)?(\d+[^,;|]*?(?:min|std|h)\.?)/i))) r.cook = (m[1] || '') + m[2];
    if (!r.total && (m = t.match(/(?:gesamt(?:zeit)?)\s*:?\s*(ca\.?\s*)?(\d+[^,;|]*?(?:min|std|h)\.?)/i))) r.total = (m[1] || '') + m[2];
  }
  const iIng = lines.findIndex(isIngHead), iSteps = lines.findIndex(isStepHead);
  const isAmountLine = t => AMOUNT_RE.test(t) && t.length <= 70 || /^(etwas|prise|salz|pfeffer|öl|olivenöl|butter)\b/i.test(t) && t.length <= 40;
  const isFact = t => /(portion|person|min\b|minuten|std\b|kcal|kalorien|schwierigkeit)/i.test(t) && t.length < 50;
  let ingLines = [], stepLines = [], headEnd;
  if (iIng >= 0 || iSteps >= 0) {
    const heads = [iIng, iSteps].filter(i => i >= 0).sort((a, b) => a - b);
    headEnd = heads[0];
    const until = i => Math.min(...heads.filter(x => x > i), lines.length);
    if (iIng >= 0) ingLines = lines.slice(iIng + 1, until(iIng));
    if (iSteps >= 0) stepLines = lines.slice(iSteps + 1, until(iSteps));
    // Zubereitung ohne Überschrift nach den Zutaten: lange Sätze am Ende der Zutatenliste sind Schritte
    if (iSteps < 0 && ingLines.length) { const k = ingLines.findIndex((l, j) => j > 1 && !isAmountLine(l.text) && l.text.length > 45); if (k > 0) { stepLines = ingLines.slice(k); ingLines = ingLines.slice(0, k); } }
    if (iIng < 0) { ingLines = lines.slice(0, iSteps).filter(l => isAmountLine(l.text)); headEnd = Math.min(headEnd, lines.findIndex(l => isAmountLine(l.text)) >= 0 ? lines.findIndex(l => isAmountLine(l.text)) : headEnd); }
  } else {
    // Ohne Überschriften: Mengen-Zeilen sind Zutaten, lange Sätze danach Schritte
    const firstIng = lines.findIndex(l => isAmountLine(l.text));
    headEnd = firstIng >= 0 ? firstIng : Math.min(3, lines.length);
    for (const l of lines.slice(headEnd)) {
      if (!stepLines.length && (isAmountLine(l.text) || (l.text.length < 40 && /:$/.test(l.text)) || (l.text.length < 30 && !/[.!?]$/.test(l.text)))) ingLines.push(l);
      else if (l.text.length > 2) stepLines.push(l);
    }
  }
  // Titel: größte Schrift im Kopf (ohne Eckdaten), sonst erste sinnvolle Zeile
  const head = lines.slice(0, Math.max(0, headEnd)).filter(l => !isFact(l.text) && l.text.length >= 3);
  if (head.length) {
    const maxH = Math.max(...head.map(l => l.h || 0));
    const t = maxH ? head.filter(l => l.h >= maxH * 0.8) : [head[0]];
    r.title = t.slice(0, 2).map(l => l.text).join(' ').replace(/[.:]$/, '');
    const rest = head.filter(l => !t.includes(l) && l.text.length > 25);
    if (rest.length) r.intro = joinLines(rest.map(l => l.text));
  }
  if (r.title) r.title = r.title.charAt(0).toUpperCase() + r.title.slice(1);
  // Zutaten mit Gruppen („Für den Teig:“)
  const groups = []; let cur = null;
  for (const l of ingLines) {
    const t = l.text.replace(/^[•·\-–*□○◦]\s*/, '');
    if (isStepHead(l)) break;
    if (/:$/.test(t) && !/^\d/.test(t) || (/^für\s/i.test(t) && !AMOUNT_RE.test(t) && t.length < 40)) { cur = { name: t.replace(/:$/, ''), items: [] }; groups.push(cur); continue; }
    if (!cur) { cur = { name: '', items: [] }; groups.push(cur); }
    const last = cur.items[cur.items.length - 1];
    // Umbrochene Zeile: beginnt klein und hat keine Menge
    if (last && /^[a-zäöü(]/.test(t) && !AMOUNT_RE.test(t)) cur.items[cur.items.length - 1] = `${last} ${t}`;
    else cur.items.push(t);
  }
  r.groups = groups.filter(g => g.items.length);
  // Schritte: Nummern beginnen einen neuen Schritt, sonst neue Absätze
  const numbered = stepLines.filter(l => /^(schritt\s*)?\d{1,2}\s*[.):]\s*|^\d{1,2}\s+[A-ZÄÖÜ]/i.test(l.text)).length >= 2;
  const steps = []; let st = null, lastP = null;
  for (const l of stepLines) {
    const m = l.text.match(/^(?:schritt\s*)?(\d{1,2})\s*[.):]?\s+(.*)$/i);
    if (numbered && m && (/[.):]/.test(l.text.slice(0, 4)) || /^[A-ZÄÖÜ]/.test(m[2]) || /^schritt/i.test(l.text))) { st = []; steps.push(st); if (m[2]) st.push(m[2]); }
    else if (!numbered && (st === null || l.p !== lastP)) { st = [l.text]; steps.push(st); }
    else { if (!st) { st = []; steps.push(st); } st.push(l.text); }
    lastP = l.p;
  }
  r.steps = steps.map(s => ({ title: '', text: joinLines(s) })).filter(s => s.text.length > 2);
  if (r.steps.length) { const sp = splitRemarks(r.steps); r.steps = sp.steps; if (sp.remark) r.remark = sp.remark; }
  r.found = !!(r.groups.length || r.steps.length);
  return r;
}

// ---------- Einkaufsliste aus geplanten Gerichten ----------
// dishes: [{ recipe, factor, label }] → zusammengefasste Liste nach Bereichen im Laden
const UNIT_NORM = { kg: ['g', 1000], g: ['g', 1], mg: ['g', 0.001], Gramm: ['g', 1], Kilogramm: ['g', 1000], l: ['ml', 1000], Liter: ['ml', 1000], ml: ['ml', 1], Milliliter: ['ml', 1], cl: ['ml', 10], dl: ['ml', 100],
  EL: ['EL', 1], Esslöffel: ['EL', 1], Tbsp: ['EL', 1], tbsp: ['EL', 1], TL: ['TL', 1], Teelöffel: ['TL', 1], tsp: ['TL', 1], 'Stück': ['', 1], 'Stk.': ['', 1],
  'Pck.': ['Pck.', 1], 'Pkt.': ['Pck.', 1], Päckchen: ['Pck.', 1], Packung: ['Pck.', 1], Packungen: ['Pck.', 1], Msp: ['Msp.', 1] };
const SHOP_AREAS = [
  ['Obst & Gemüse', /(apfel|äpfel|banane|birne|zitrone|limette|orange|beere|tomate|gurke|paprika|zwiebel|knoblauch|karotte|möhre|kartoffel|süßkartoffel|salat|spinat|zucchini|aubergine|brokkoli|blumenkohl|kohl|lauch|porree|sellerie|pilz|champignon|avocado|ingwer|chili|peperoni|kräuter|petersilie|basilikum|schnittlauch|koriander|dill|minze|rucola|mais|erbse|bohne|kürbis|fenchel|radieschen|rote bete|frühlingszwiebel|schalotte|mango|ananas|traube|rosmarin|thymian)/i],
  ['Fleisch & Fisch', /(hähnchen|huhn|hühn|pute|rind|schwein|hack|speck|schinken|wurst|salami|chorizo|lachs|thunfisch|garnele|fisch|filet|steak|lamm|kalb|bacon)/i],
  ['Kühlregal', /(milch|sahne|schmand|crème|creme fraiche|quark|joghurt|butter|käse|parmesan|mozzarella|feta|ricotta|mascarpone|frischkäse|ei\b|eier|eigelb|eiweiß|tofu|hefe|blätterteig|pizzateig)/i],
  ['Brot & Backen', /(mehl|zucker|backpulver|natron|vanille|kakao|schokolade|brot|brötchen|toast|tortilla|wrap|puderzucker|stärke|gelatine|mandel|nuss|nüsse|haselnuss|walnuss|rosine|haferflocken|honig|ahornsirup)/i],
  ['Nudeln, Reis & Konserven', /(nudel|pasta|spaghetti|penne|tagliatelle|lasagne|gnocchi|spätzle|reis|risotto|couscous|bulgur|quinoa|linsen|kichererbse|dose|passata|tomatenmark|gehackte tomaten|kokosmilch|brühe|fond|bouillon)/i],
  ['Gewürze, Öl & Saucen', /(salz|pfeffer|paprikapulver|curry|kreuzkümmel|kümmel|zimt|muskat|oregano|gewürz|öl\b|olivenöl|essig|balsamico|senf|ketchup|sojasauce|sojasoße|worcester|tabasco|sambal|lorbeer|chiliflocken)/i],
];
// Prüfreihenfolge: Konserven & Gewürze zuerst („gehackte Tomaten“, „Kokosmilch“, „Paprikapulver“), Obst & Gemüse zuletzt
const AREA_CHECK = [4, 5, 1, 2, 3, 0];
const STAPLE = /^(salz|pfeffer|wasser|öl|olivenöl|sonnenblumenöl|rapsöl|zucker|salz und pfeffer|pfeffer und salz|eiswasser|warmes wasser|kaltes wasser)$/i;
const shopKey = name => String(name).toLowerCase().replace(/\([^)]*\)/g, ' ').split(/,| zum | für | nach /)[0]
  .replace(/\b(frisch|frische|frischer|frisches|gehackt|gehackte|gewürfelt|gerieben|geriebener|fein|grob|klein|groß|große|mittelgroß|mittelgroße|tk|bio|optional|evtl\.?|ca\.?)\b/g, ' ')
  .replace(/\s+/g, ' ').trim().replace(/(n|en|e|s)$/, '');
export function buildShoppingList(dishes) {
  const map = new Map();
  for (const d of dishes) {
    for (const g of d.recipe.groups || []) for (const line of g.items || []) {
      const p = scaleIngredient(line, d.factor || 1), raw = splitIngredient(line);
      const name = (p.name || raw.name || String(line)).trim(); if (!name) continue;
      const key = shopKey(name) || name.toLowerCase();
      const e = map.get(key) || { key, name, qty: {}, free: false, from: new Set() };
      e.from.add(d.label);
      const n = raw.qty ? raw.qty[raw.qty.length - 1] * (d.factor || 1) : null;
      const [u, f] = UNIT_NORM[raw.unit] || [SINGULAR[raw.unit] || raw.unit || '', 1];
      if (n != null && isFinite(n)) e.qty[u] = (e.qty[u] || 0) + n * f; else e.free = true;
      map.set(key, e);
    }
  }
  const fmtAmount = (v, u) => {
    if (u === 'g' && v >= 1000) return `${String(Math.round(v / 100) / 10).replace('.', ',')} kg`;
    if (u === 'ml' && v >= 1000) return `${String(Math.round(v / 100) / 10).replace('.', ',')} l`;
    if (u === 'g' || u === 'ml') return `${Math.round(v / (v >= 100 ? 10 : 5)) * (v >= 100 ? 10 : 5) || Math.round(v)} ${u}`;
    const r = Math.round(v * 4) / 4, w = Math.floor(r), fr = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[r - w] || '';
    const num = w ? `${w}${fr ? ` ${fr}` : ''}` : fr || String(r);
    const unit = u && r > 1 ? (PLURAL[u] || u) : u;
    return `${num}${unit ? ` ${unit}` : ''}`;
  };
  const items = [...map.values()].map(e => {
    const parts = Object.entries(e.qty).map(([u, v]) => fmtAmount(v, u));
    return { key: e.key, name: e.name.charAt(0).toUpperCase() + e.name.slice(1), amount: parts.join(' + '), from: [...e.from],
      area: STAPLE.test(e.key) || STAPLE.test(e.name) ? 'Vorrat (meist da)' : (AREA_CHECK.map(i => SHOP_AREAS[i]).find(([, re]) => re.test(e.name))?.[0] || 'Sonstiges') };
  });
  const order = [...SHOP_AREAS.map(a => a[0]), 'Sonstiges', 'Vorrat (meist da)'];
  return order.map(a => ({ area: a, items: items.filter(i => i.area === a).sort((x, y) => x.name.localeCompare(y.name, 'de')) })).filter(g => g.items.length);
}
