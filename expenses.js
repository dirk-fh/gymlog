// Gemeinsame Ausgaben zu zweit: wer hat was bezahlt, wer schuldet wem wie viel.
// Jede Person speichert nur die Einträge, die sie selbst anlegt; die verbundene Person bekommt sie
// über die Partner-Zusammenfassung. Die Bilanz entsteht aus beiden Listen zusammen.
// Beträge in Cent. Sicht der Person, die den Eintrag angelegt hat:
//   paidBy: 'me' | 'other'  – wer bezahlt hat
//   myPart: Anteil in Cent, der auf die anlegende Person selbst entfällt (der Rest auf die andere)
// Ausgleichszahlungen sind normale Einträge mit settle: true.

export function parseCents(s) {
  let t = String(s ?? '').trim().replace(/[\s€]/g, '');
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, ''); // 1.234,56
  t = t.replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}
export const fmtEur = c => (c / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
export const centsInput = c => (c / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });

// Aufteilung → Anteil der anlegenden Person
export function myPartFor(split, amount, custom = 0) {
  if (split === 'other') return 0;
  if (split === 'me') return amount;
  if (split === 'custom') return Math.max(0, Math.min(amount, custom));
  return Math.round(amount / 2);
}

// Einheitliche Sicht aus meiner Perspektive. net > 0: die andere Person schuldet mir diesen Betrag.
export function viewOf(e, own) {
  const paidByMe = own ? e.paidBy === 'me' : e.paidBy === 'other';
  const myShare = own ? e.myPart : e.amount - e.myPart;
  const net = paidByMe ? e.amount - myShare : -myShare;
  return { ...e, own, paidByMe, myShare, otherShare: e.amount - myShare, net };
}

export function mergeExpenses(mine = [], theirs = []) {
  const ok = e => e && Number.isFinite(e.amount) && Number.isFinite(e.myPart);
  return [...mine.filter(ok).map(e => viewOf(e, true)), ...theirs.filter(ok).map(e => viewOf(e, false))]
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.at || '').localeCompare(a.at || ''));
}

// Bilanz gesamt und je Gruppe ('' = Allgemein)
export function balances(list) {
  const by = {}; let total = 0;
  for (const e of list) { const g = e.group || ''; by[g] = (by[g] || 0) + e.net; total += e.net; }
  return { total, by };
}

// Ausgleich: Einträge, die die Bilanz (einer Gruppe oder gesamt) auf null bringen
export function settleEntries(bal, scope, amount, base) {
  const one = (group, b, amt) => ({ ...base, id: base.id + (group ? '-' + group : ''), group: group || undefined, settle: true,
    amount: amt, paidBy: b < 0 ? 'me' : 'other', myPart: b < 0 ? 0 : amt });
  if (scope !== 'all') return [one(scope, bal.by[scope] || 0, amount)];
  if (amount === Math.abs(bal.total)) return Object.entries(bal.by).filter(([, b]) => b).map(([g, b]) => one(g, b, Math.abs(b)));
  return [one('', bal.total, amount)];
}
