import { loescheEntwurf } from './entwurf'
import { pruefeDaten, type Befund } from './pruefung'
import type { AppDaten } from './typen'

const SCHLUESSEL = 'stay-on-track'
const KOPIE = 'stay-on-track-unlesbar'
const BEFUND = 'stay-on-track-befund'
/** Eigene Daten, solange Beispieldaten angezeigt werden */
const EIGENE = 'stay-on-track-eigene'

export const rohdaten = () => localStorage.getItem(SCHLUESSEL)

/**
 * Lädt und prüft die Daten. Beschädigte Teile werden repariert oder ausgelassen, das Original bleibt als Kopie erhalten.
 * null = noch nicht eingerichtet oder nicht zu retten.
 */
export function laden(): AppDaten | null {
  const roh = rohdaten()
  if (roh === null) return null
  let geprueft: ReturnType<typeof pruefeDaten> = null
  try {
    geprueft = pruefeDaten(JSON.parse(roh))
  } catch {
    // unlesbar, siehe unten
  }
  const befund = geprueft?.befund
  if (befund && !befund.entfernt && !befund.korrigiert && !befund.angaben) return geprueft!.daten
  try {
    // Erst die Kopie, dann überschreiben
    localStorage.setItem(KOPIE, roh)
    if (geprueft) {
      localStorage.setItem(BEFUND, JSON.stringify(befund))
      speichern(geprueft.daten)
    }
  } catch {
    // Speicher voll: Das Original bleibt unverändert stehen
  }
  return geprueft?.daten ?? null
}

/** Was beim Laden repariert wurde, bis die Person es bestätigt hat */
export function ladeBefund(): Befund | null {
  try {
    return JSON.parse(localStorage.getItem(BEFUND) ?? 'null')
  } catch {
    return null
  }
}
export const befundGelesen = () => localStorage.removeItem(BEFUND)

export const gibtUnlesbareDaten = () => localStorage.getItem(KOPIE) !== null

/** Wirft einen Fehler, wenn der Speicher voll oder gesperrt ist */
export const speichern = (daten: AppDaten) => localStorage.setItem(SCHLUESSEL, JSON.stringify(daten))

export function allesLoeschen() {
  localStorage.removeItem(SCHLUESSEL)
  localStorage.removeItem(KOPIE)
  localStorage.removeItem(EIGENE)
  befundGelesen()
  loescheEntwurf()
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
