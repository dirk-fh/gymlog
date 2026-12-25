// Zugangsdaten zu Supabase (Project Settings → API).
// Beide Werte dürfen öffentlich im Code stehen: Der Schlüssel erlaubt nur das,
// was die Zugriffsregeln (setup.sql) zulassen – also nur eigene Daten
// nach dem Login.
//
// Leer lassen = lokaler Modus ohne Login (Daten nur auf diesem Gerät).

export const SUPABASE_URL = 'https://yscwryytljdpvdfszxye.supabase.co';        // z. B. 'https://abcdefgh.supabase.co'
export const SUPABASE_ANON_KEY = 'sb_publishable_lfsgJY879JAJqwSrBQXEBA_uNBDX5Wr';   // „anon public“ bzw. „publishable“ Schlüssel
