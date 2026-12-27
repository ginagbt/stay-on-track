import { useEffect, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { sofortUebernehmen } from '../logic/aktualisierung'

/** Liefert eine Funktion zum Aktualisieren, sobald eine neue Fassung der App bereitliegt und nicht schon beim Öffnen übernommen wurde. Sonst null. */
export function useNeueVersion() {
  const [aktualisieren, setAktualisieren] = useState<(() => void) | null>(null)
  useEffect(() => {
    const starten = registerSW({
      onNeedRefresh: () => {
        if (sofortUebernehmen(performance.now(), location.hash)) void starten(true)
        else setAktualisieren(() => () => void starten(true))
      },
      onRegisteredSW: (_, anmeldung) => {
        // Installierte Apps laufen lange im Hintergrund weiter. Beim Zurückkehren neu nachsehen.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') anmeldung?.update().catch(() => {})
        })
      },
    })
  }, [])
  return aktualisieren
}
