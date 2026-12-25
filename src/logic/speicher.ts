import type { AppDaten } from './typen'

const SCHLUESSEL = 'stay-on-track'
const KOPIE = 'stay-on-track-unlesbar'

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
}
