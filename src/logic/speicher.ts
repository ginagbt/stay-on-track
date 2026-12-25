import type { AppDaten } from './typen'

const SCHLUESSEL = 'stay-on-track'

export function laden(): AppDaten | null {
  try {
    const daten = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null')
    const gueltig =
      daten?.schema === 1 && daten.einstellungen && Array.isArray(daten.dosen) && daten.dosen.length > 0 && Array.isArray(daten.eintraege)
    return gueltig ? daten : null
  } catch {
    return null
  }
}

/** Wirft einen Fehler, wenn der Speicher voll oder gesperrt ist */
export const speichern = (daten: AppDaten) => localStorage.setItem(SCHLUESSEL, JSON.stringify(daten))

export const allesLoeschen = () => localStorage.removeItem(SCHLUESSEL)
