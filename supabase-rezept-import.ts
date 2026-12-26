// Gymlog – Supabase Edge Function "rezept-import"
// Liest eine Rezept-Webseite aus und gibt die darin hinterlegten Rezeptdaten zurück.
// Browser dürfen fremde Webseiten nicht direkt laden, deshalb übernimmt das dieser kleine Server-Baustein.
//
// Einrichten: Supabase → Edge Functions → "Deploy a new function" → "Via Editor"
//   Name: rezept-import  → diesen Text komplett einfügen → Deploy.
//   "Verify JWT" eingeschaltet lassen: Dann können nur angemeldete Gymlog-Konten die Funktion nutzen.
//
// Es werden keine Daten gespeichert. Die App schickt nur die Adresse der Rezeptseite.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const MAX_HTML = 4 * 1024 * 1024;   // 4 MB
const MAX_IMAGE = 3 * 1024 * 1024;  // 3 MB
// Viele Rezeptseiten (z. B. Chefkoch) blockieren Anfragen, die sich als Bot ausgeben. Darum wie ein normaler Browser.
const UAS = [
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
];

// Nur öffentliche Webseiten: keine internen Adressen
function allowed(u: URL) {
  if (!['http:', 'https:'].includes(u.protocol)) return false;
  const h = u.hostname.toLowerCase();
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.localhost')) return false;
  if (/^\[?[0-9a-f:]+\]?$/.test(h) && h.includes(':')) return false; // IPv6-Literale
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224) return false;
  }
  return true;
}

async function fetchLimited(url: string, accept: string, max: number, referer = '') {
  let last: unknown;
  for (const ua of UAS) {
    try { return await fetchOnce(url, accept, max, ua, referer); }
    catch (e) { last = e; const m = e instanceof Error ? e.message : ''; if (m === 'too_large' || m === 'blocked' || m === 'http_404') break; }
  }
  throw last;
}

async function fetchOnce(url: string, accept: string, max: number, ua: string, referer: string) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': ua, 'Accept': accept, 'Accept-Language': 'de-DE,de;q=0.9,en;q=0.7', 'Cache-Control': 'no-cache', ...(referer ? { 'Referer': referer } : {}) }, redirect: 'follow', signal: ctrl.signal });
    if (!res.ok || !res.body) throw new Error(`http_${res.status}`);
    if (!allowed(new URL(res.url))) throw new Error('blocked');
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > max) { await reader.cancel(); throw new Error('too_large'); }
      chunks.push(value);
    }
    const buf = new Uint8Array(size); let o = 0;
    for (const c of chunks) { buf.set(c, o); o += c.length; }
    return { buf, type: res.headers.get('content-type') || '', finalUrl: res.url };
  } finally { clearTimeout(t); }
}

const meta = (html: string, key: string) => {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, 'i');
  const tag = html.match(re)?.[0];
  return tag?.match(/content=["']([^"']*)["']/i)?.[1] || '';
};

// Bild-Adresse aus den Rezeptdaten (schema.org) oder dem Vorschaubild der Seite
function findImage(blocks: string[], html: string): string {
  const pick = (img: any): string => typeof img === 'string' ? img : Array.isArray(img) ? pick(img[0]) : img?.url || img?.contentUrl || '';
  const walk = (n: any): string => {
    if (!n || typeof n !== 'object') return '';
    if (Array.isArray(n)) { for (const x of n) { const r = walk(x); if (r) return r; } return ''; }
    const t = n['@type']; const isRecipe = t === 'Recipe' || (Array.isArray(t) && t.includes('Recipe'));
    if (isRecipe && n.image) return pick(n.image);
    return walk(n['@graph']);
  };
  for (const b of blocks) { try { const r = walk(JSON.parse(b)); if (r) return r; } catch { /* ungültiges JSON überspringen */ } }
  return meta(html, 'og:image') || meta(html, 'twitter:image');
}

function toBase64(buf: Uint8Array) {
  let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(s);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let url: URL;
  try { url = new URL((await req.json()).url); } catch { return json({ error: 'invalid_url' }, 400); }
  if (!allowed(url)) return json({ error: 'invalid_url' }, 400);

  try {
    const page = await fetchLimited(url.href, 'text/html,application/xhtml+xml', MAX_HTML);
    if (!/html|xml/i.test(page.type)) return json({ error: 'not_html' }, 422);
    const html = new TextDecoder().decode(page.buf);
    const blocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1].trim());
    const info = {
      title: meta(html, 'og:title') || html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() || '',
      description: meta(html, 'og:description') || meta(html, 'description'),
      siteName: meta(html, 'og:site_name') || new URL(page.finalUrl).hostname.replace(/^www\./, ''),
    };
    let image: string | null = null;
    const imgUrl = findImage(blocks, html);
    if (imgUrl) {
      try {
        const abs = new URL(imgUrl, page.finalUrl);
        if (allowed(abs)) {
          const img = await fetchLimited(abs.href, 'image/avif,image/webp,image/jpeg,image/png,image/*;q=0.8', MAX_IMAGE, page.finalUrl);
          const type = img.type.split(';')[0];
          if (/^image\/(jpeg|png|webp)$/.test(type)) image = `data:${type};base64,${toBase64(img.buf)}`;
        }
      } catch { /* Rezept auch ohne Bild übernehmen */ }
    }
    return json({ url: page.finalUrl, jsonld: blocks, meta: info, image });
  } catch (e) {
    const m = e instanceof Error ? e.message : '';
    // Genaue Ursache mitschicken, damit die App sie anzeigen kann (z. B. http_403 = Seite blockiert)
    const error = m === 'too_large' ? 'too_large' : m === 'http_403' || m === 'http_429' || m === 'http_503' ? 'blocked' : m === 'http_404' ? 'not_found' : 'unreachable';
    return json({ error, detail: m || (e instanceof DOMException && e.name === 'AbortError' ? 'timeout' : 'fetch_failed') }, 502);
  }
});
