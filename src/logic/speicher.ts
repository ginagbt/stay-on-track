import type { AppDaten } from './typen'

const SCHLUESSEL = 'stay-on-track'
const KOPIE = 'stay-on-track-unlesbar'
/** Eigene Daten, solange Beispieldaten angezeigt werden */
const EIGENE = 'stay-on-track-eigene'

export const rohdaten = () => localStorage.getItem(SCHLUESSEL)

export function laden(): AppDaten | null {
  const roh = rohdaten()
  if (roh === null) return null
  try {
    const daten = JSON.parse(roh)
    if (daten?.schema === 1 && daten.einstellungen && Array.isArray(daten.dosen) && daten.dosen.length > 0 && Array.isArray(daten.eintraege))
      return daten
  } catch {
    // unlesbar, siehe unten
  }
  // Nicht verwerfen: Eine Kopie bleibt erhalten, auch wenn die App neu eingerichtet wird
  localStorage.setItem(KOPIE, roh)
  return null
}

export const gibtUnlesbareDaten = () => localStorage.getItem(KOPIE) !== null

/** Wirft einen Fehler, wenn der Speicher voll oder gesperrt ist */
export const speichern = (daten: AppDaten) => localStorage.setItem(SCHLUESSEL, JSON.stringify(daten))

export function allesLoeschen() {
  localStorage.removeItem(SCHLUESSEL)
  localStorage.removeItem(KOPIE)
  localStorage.removeItem(EIGENE)
}

/** Legt die eigenen Daten beiseite, damit Beispieldaten sie nicht überschreiben */
export const eigeneBeiseitelegen = (daten: AppDaten) => localStorage.setItem(EIGENE, JSON.stringify(daten))

/** Holt die eigenen Daten zurück. null = es gab keine */
export function eigeneZurueckholen(): AppDaten | null {
  const eigene = localStorage.getItem(EIGENE)
  if (eigene === null) localStorage.removeItem(SCHLUESSEL)
  else localStorage.setItem(SCHLUESSEL, eigene)
  localStorage.removeItem(EIGENE)
  return laden()
}
