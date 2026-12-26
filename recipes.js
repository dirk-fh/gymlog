// Rezepte: Webseiten-Daten (schema.org) in ein einheitliches Rezept umwandeln und
// daraus ein PDF im Gymlog-Rezeptlayout erzeugen. Läuft komplett im Browser.

// ---------- Rezept-Format ----------
// { id, kind: 'recipe' | 'pdf', title, subtitle, category, intro, servings, prep, cook, total,
//   groups: [{ name, items: [] }], steps: [{ title, text }], tip, note,
//   image: Speicherpfad oder data-URL, pdf: Speicherpfad (nur kind 'pdf'),
//   source: { url, site }, fav, by, createdAt }

export const newRecipe = () => ({ kind: 'recipe', title: '', subtitle: '', category: '', intro: '', servings: '', prep: '', cook: '', total: '', groups: [], steps: [], tip: '', note: '', image: null, source: null, fav: false });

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
    text = clean(text); name = clean(name);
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
  return {
    ...base, found: true, title, subtitle,
    category: [first(r.recipeCategory), first(r.recipeCuisine)].map(clean).filter(Boolean).join(' · '),
    intro: clean(first(r.description) || res.meta?.description),
    servings: yieldTxt.replace(/\s*(portionen|portion|servings?|personen|stück)\b.*$/i, '').trim() || yieldTxt,
    prep: fmtMin(prep), cook: fmtMin(cook), total: fmtMin(total),
    groups: [{ name: '', items: [].concat(r.recipeIngredient || r.ingredients || []).map(clean).filter(Boolean) }].filter(g => g.items.length),
    steps: stepsOf(r.recipeInstructions),
    note: `Quelle: ${[author, site].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · ')}${res.url ? ` – ${res.url}` : ''}`,
  };
}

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
const C = { cat: [122, 139, 111], title: [36, 49, 43], text: [60, 60, 58], muted: [120, 120, 116], box: [239, 238, 232], light: [247, 246, 242], num: [210, 122, 58] };
// Standardschriften im PDF kennen nur westeuropäische Zeichen
const PDF_MAP = { '⅓': '1/3', '⅔': '2/3', '⅛': '1/8', '−': '-', '‑': '-', '\u2009': ' ', '\u202f': ' ', '×': 'x' };
const WINANSI = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const pdfText = s => String(s ?? '').replace(/[⅓⅔⅛−‑\u2009\u202f×]/g, c => PDF_MAP[c]).split('').filter(c => c.charCodeAt(0) <= 255 || WINANSI.includes(c)).join('');

export async function buildRecipePdf(r, imageSrc) {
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
  const facts = [['Portionen', r.servings], ['Vorbereitung', r.prep], ['Kochzeit', r.cook], ['Gesamt', r.total]].filter(f => f[1]);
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

  // Zutaten in zwei Spalten
  const groups = (r.groups || []).filter(g => g.items.length || g.name);
  if (groups.length) {
    ensure(20);
    font(13, true); color(C.title); doc.text('Zutaten', L, y); y += 6;
    const colW = (W - 4) / 2 - 8, rowH = 6.2;
    const heightOf = g => (g.name ? rowH + 0.6 : 0) + g.items.reduce((a, it) => { font(9.5, false); return a + doc.splitTextToSize(pdfText(it), colW).length * rowH; }, 0) + 2;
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
        g.items.forEach(it => { font(9.5, false); color(C.text); doc.splitTextToSize(pdfText(it), colW).forEach(l => { doc.text(l, x, cy); cy += rowH; }); });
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
  if (r.note) { y += 1; para(r.note, 8, false, C.muted, L, W, 1.35); }
  return doc.output('blob');
}

export const pdfFileName = r => `${(r.title || 'Rezept').replace(/[^\wäöüÄÖÜß -]+/g, '').trim().replace(/\s+/g, '_').slice(0, 60) || 'Rezept'}.pdf`;
