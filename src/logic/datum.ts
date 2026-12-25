import type { Datum } from './typen'

const TAG_MS = 86_400_000

/** Über UTC gerechnet, damit die Zeitumstellung keine Tage verschiebt */
function alsUtc(datum: Datum): number {
  const [j, m, t] = datum.split('-').map(Number)
  return Date.UTC(j, m - 1, t)
}

export function heute(jetzt = new Date()): Datum {
  const zwei = (n: number) => String(n).padStart(2, '0')
  return `${jetzt.getFullYear()}-${zwei(jetzt.getMonth() + 1)}-${zwei(jetzt.getDate())}`
}

export function tageZwischen(von: Datum, bis: Datum): number {
  return Math.round((alsUtc(bis) - alsUtc(von)) / TAG_MS)
}

export function plusTage(datum: Datum, tage: number): Datum {
  return new Date(alsUtc(datum) + tage * TAG_MS).toISOString().slice(0, 10)
}

export const wochentag = (datum: Datum) => new Date(alsUtc(datum)).getUTCDay()

export const WOCHENTAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']

export function formatDatum(datum: Datum): string {
  const [j, m, t] = datum.split('-')
  return `${t}.${m}.${j}`
}

/**
 * Nächste Wocheneingabe: der gewählte Wochentag, der einer Woche Abstand am nächsten liegt
 * (4 bis 10 Tage nach dem letzten Eintrag). Ohne Eintrag ist die Eingabe sofort fällig.
 */
export function naechsteEingabe(letzterEintrag: Datum | null, erinnerungTag: number, stichtag: Datum): Datum {
  if (!letzterEintrag) return stichtag
  const start = plusTage(letzterEintrag, 4)
  return plusTage(start, (erinnerungTag - wochentag(start) + 7) % 7)
}

/** Zum Beispiel "Montag, 5. Januar" */
export const formatTag = (datum: Datum) =>
  new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(alsUtc(datum))

/** Fortlaufende Nummer der Kalenderwoche, wechselt jeden Montag */
export const wochennummer = (datum: Datum) => Math.floor((alsUtc(datum) / TAG_MS + 3) / 7)
