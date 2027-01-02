import { ChartLine, FileText, House, RefreshCw, Settings } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { BefundHinweis } from './components/BefundHinweis'
import { useNeueVersion } from './components/neueVersion'
import { setzeDarstellung } from './logic/darstellung'
import { regelwerk } from './logic/regelwerk'
import { beispieldaten } from './logic/beispiel'
import { loescheEntwurf } from './logic/entwurf'
import { allesLoeschen, befundGelesen, eigeneBeiseitelegen, eigeneZurueckholen, ladeBefund, laden, rohdaten, speichern } from './logic/speicher'
import type { AppDaten, WirkstoffId } from './logic/typen'
import { Bericht } from './screens/Bericht'
import { DosisAendern } from './screens/DosisAendern'
import { Einrichtung } from './screens/Einrichtung'
import { Einstellungen } from './screens/Einstellungen'
import { EintragScreen } from './screens/Eintrag'
import { Ergebnis } from './screens/Ergebnis'
import { Start } from './screens/Start'
import { Verlauf } from './screens/Verlauf'

const NAVIGATION = [
  ['start', 'Start', House],
  ['verlauf', 'Verlauf', ChartLine],
  ['bericht', 'Bericht', FileText],
  ['einstellungen', 'Einstellungen', Settings],
] as const

/** Der Startbildschirm hieß früher „Heute“. Alte Lesezeichen führen weiter zum richtigen Ziel. */
export const zielVon = (hash: string) => hash.replace(/^#\/?/, '').replace(/^heute(?=\/|$)/, 'start')

const leseRoute = () => {
  const ziel = zielVon(location.hash)
  if (location.hash.startsWith('#/heute') && ziel.startsWith('start')) history.replaceState(null, '', `#/${ziel}`)
  return ziel.split('/')
}

export function gehe(ziel: string, ersetzen = false) {
  if (ersetzen) location.replace(`#/${ziel}`)
  else location.hash = `/${ziel}`
}

export function App() {
  const [daten, setDaten] = useState(laden)
  const [befund, setBefund] = useState(ladeBefund)
  const [route, setRoute] = useState(leseRoute)
  const stand = useRef(rohdaten())
  const aktualisieren = useNeueVersion()

  useEffect(() => {
    const beiWechsel = () => setRoute(leseRoute())
    // Ist die App doppelt geöffnet, übernimmt jedes Fenster die Änderungen des anderen
    const abgleichen = () => {
      if (rohdaten() === stand.current) return
      stand.current = rohdaten()
      setDaten(laden())
      setBefund(ladeBefund())
    }
    addEventListener('hashchange', beiWechsel)
    addEventListener('storage', abgleichen)
    document.addEventListener('visibilitychange', abgleichen)
    return () => {
      removeEventListener('hashchange', beiWechsel)
      removeEventListener('storage', abgleichen)
      document.removeEventListener('visibilitychange', abgleichen)
    }
  }, [])

  const eingerichtet = daten !== null
  useEffect(() => {
    // Bittet das Handy schon beim ersten Start und nach der Einrichtung, die Daten nicht von selbst zu löschen
    navigator.storage?.persist?.().catch(() => {})
  }, [eingerichtet])

  const darstellung = daten?.einstellungen.darstellung
  useEffect(() => setzeDarstellung(darstellung), [darstellung])

  /** Speichert zuerst auf dem Gerät. Gibt false zurück, wenn das nicht klappt. */
  const sichern = (neu: AppDaten) => {
    try {
      speichern(neu)
    } catch {
      alert('Speichern klappt gerade nicht. Bitte prüfe den freien Speicher oder ob dein Browser im privaten Modus ist.')
      return false
    }
    stand.current = rohdaten()
    setDaten(neu)
    return true
  }
  const loeschen = () => {
    allesLoeschen()
    stand.current = null
    setDaten(null)
    setBefund(null)
    gehe('start', true)
  }

  const beispielLaden = (wirkstoff: WirkstoffId) => {
    try {
      // Beim Wechsel zwischen den Beispielen liegen die eigenen Daten schon bereit
      if (!daten!.beispiel) eigeneBeiseitelegen(daten!)
    } catch {
      return alert('Das klappt gerade nicht. Bitte prüfe den freien Speicher.')
    }
    loescheEntwurf()
    if (sichern(beispieldaten(wirkstoff).daten)) gehe('start')
  }
  const beispielEntfernen = () => {
    loescheEntwurf()
    const eigene = eigeneZurueckholen()
    setBefund(ladeBefund())
    stand.current = rohdaten()
    setDaten(eigene)
    gehe('start')
  }

  const [seite, id] = route
  const inhalt = () => {
    if (!daten) return <Einrichtung sichern={sichern} />
    switch (seite) {
      case 'eintrag':
        return <EintragScreen daten={daten} sichern={sichern} />
      case 'ergebnis': {
        const i = daten.eintraege.findIndex((e) => e.id === id)
        const eintrag = daten.eintraege[i]
        return eintrag ? <Ergebnis eintrag={eintrag} vorheriger={daten.eintraege[i - 1]} einstellungen={daten.einstellungen} /> : <Start daten={daten} sichern={sichern} beispielLaden={beispielLaden} />
      }
      case 'dosis':
        return <DosisAendern daten={daten} sichern={sichern} />
      case 'verlauf':
        return <Verlauf daten={daten} sichern={sichern} />
      case 'bericht':
        return <Bericht daten={daten} />
      case 'einstellungen':
        return (
          <Einstellungen
            daten={daten}
            sichern={sichern}
            loeschen={loeschen}
            beispielLaden={beispielLaden}
            beispielEntfernen={beispielEntfernen}
            zumTelefon={id === 'telefon'}
          />
        )
      default:
        return <Start daten={daten} sichern={sichern} beispielLaden={beispielLaden} />
    }
  }
  const vollbild = !daten || seite === 'eintrag'
  const aktiv = NAVIGATION.some(([ziel]) => ziel === seite) ? seite : 'start'

  return (
    <>
      <main key={daten ? `${seite}/${id ?? ''}/${daten.beispiel ?? ''}` : 'einrichtung'} className={vollbild ? 'vollbild' : undefined}>
        {aktualisieren && (!daten || seite !== 'eintrag') && (
          <button type="button" className="neue-version nicht-drucken" onClick={aktualisieren}>
            <RefreshCw aria-hidden="true" />
            Neue Version verfügbar – tippen zum Aktualisieren
          </button>
        )}
        {daten && befund && !vollbild && (
          <BefundHinweis
            befund={befund}
            gelesen={() => {
              befundGelesen()
              setBefund(null)
            }}
          />
        )}
        {daten?.beispiel && <p className="beispiel-hinweis nicht-drucken">Beispieldaten, frei erfunden</p>}
        {inhalt()}
        <p className="prototyp nicht-drucken">{regelwerk.texte.prototyp}</p>
      </main>
      {!vollbild && (
        <nav className="nicht-drucken" aria-label="Hauptmenü">
          {NAVIGATION.map(([ziel, name, Icon]) => (
            <a key={ziel} href={`#/${ziel}`} aria-current={aktiv === ziel ? 'page' : undefined}>
              <Icon aria-hidden="true" />
              {name}
            </a>
          ))}
        </nav>
      )}
    </>
  )
}
