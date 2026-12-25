import { useEffect, useState } from 'react'
import { regelwerk } from './logic/regelwerk'
import { allesLoeschen, laden, speichern } from './logic/speicher'
import type { AppDaten } from './logic/typen'
import { Bericht } from './screens/Bericht'
import { DosisErhoeht } from './screens/DosisErhoeht'
import { Einrichtung } from './screens/Einrichtung'
import { EintragScreen } from './screens/Eintrag'
import { Ergebnis } from './screens/Ergebnis'
import { Heute } from './screens/Heute'
import { Verlauf } from './screens/Verlauf'

const NAVIGATION = [
  ['heute', 'Heute'],
  ['verlauf', 'Verlauf'],
  ['bericht', 'Bericht'],
  ['einstellungen', 'Einstellungen'],
] as const

const leseRoute = () => location.hash.replace(/^#\/?/, '').split('/')

export function gehe(ziel: string, ersetzen = false) {
  if (ersetzen) location.replace(`#/${ziel}`)
  else location.hash = `/${ziel}`
}

export function App() {
  const [daten, setDaten] = useState(laden)
  const [route, setRoute] = useState(leseRoute)

  useEffect(() => {
    const beiWechsel = () => setRoute(leseRoute())
    addEventListener('hashchange', beiWechsel)
    return () => removeEventListener('hashchange', beiWechsel)
  }, [])

  /** Speichert zuerst auf dem Gerät. Gibt false zurück, wenn das nicht klappt. */
  const sichern = (neu: AppDaten) => {
    try {
      speichern(neu)
    } catch {
      alert('Speichern ist auf diesem Gerät gerade nicht möglich. Bitte prüfen Sie den freien Speicher oder den privaten Modus des Browsers.')
      return false
    }
    setDaten(neu)
    return true
  }
  const loeschen = () => {
    if (!confirm('Wirklich alle Daten löschen? Das kann nicht rückgängig gemacht werden.')) return
    allesLoeschen()
    setDaten(null)
    gehe('heute', true)
  }

  const [seite, id] = route
  const inhalt = () => {
    if (!daten) return <Einrichtung key="neu" daten={null} sichern={sichern} />
    switch (seite) {
      case 'eintrag':
        return <EintragScreen daten={daten} sichern={sichern} />
      case 'ergebnis': {
        const eintrag = daten.eintraege.find((e) => e.id === id)
        return eintrag ? <Ergebnis key={id} eintrag={eintrag} einstellungen={daten.einstellungen} /> : <Heute daten={daten} />
      }
      case 'dosis':
        return <DosisErhoeht daten={daten} sichern={sichern} />
      case 'verlauf':
        return <Verlauf daten={daten} sichern={sichern} />
      case 'bericht':
        return <Bericht daten={daten} />
      case 'einstellungen':
        return <Einrichtung key="aendern" daten={daten} sichern={sichern} loeschen={loeschen} />
      default:
        return <Heute daten={daten} />
    }
  }
  const aktiv = NAVIGATION.some(([ziel]) => ziel === seite) ? seite : 'heute'

  return (
    <>
      <p className="prototyp nicht-drucken">{regelwerk.texte.prototyp}</p>
      <main>{inhalt()}</main>
      {daten && seite !== 'eintrag' && (
        <nav className="nicht-drucken" aria-label="Hauptmenü">
          {NAVIGATION.map(([ziel, name]) => (
            <a key={ziel} href={`#/${ziel}`} aria-current={aktiv === ziel ? 'page' : undefined}>
              {name}
            </a>
          ))}
        </nav>
      )}
    </>
  )
}
