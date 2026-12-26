import { useEffect, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'

/** Liefert eine Funktion zum Aktualisieren, sobald eine neue Fassung der App bereitliegt. Sonst null. */
export function useNeueVersion() {
  const [aktualisieren, setAktualisieren] = useState<(() => void) | null>(null)
  useEffect(() => {
    const starten = registerSW({
      onNeedRefresh: () => setAktualisieren(() => () => void starten(true)),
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
