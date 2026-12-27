import { Phone, PhoneCall, Share2 } from 'lucide-react'
import { telLink } from '../logic/kontakt'
import type { Kontakt } from '../logic/regelwerk'
import type { Einstellungen, Stufe } from '../logic/typen'
import { AnbieterKnopf } from './Anbieter'

export function KontaktWeg({ art, e, stufe }: { art: Kontakt; e: Einstellungen; stufe: Stufe }) {
  switch (art) {
    case 'praxis':
      return e.praxisTelefon ? (
        <a className={stufe === 1 ? 'knopf' : 'knopf haupt'} href={telLink(e.praxisTelefon)}>
          <Phone aria-hidden="true" />
          <span>
            {e.praxisName || 'Eigene Praxis'} anrufen
            <small>{e.praxisTelefon}</small>
          </span>
        </a>
      ) : (
        <a className="knopf" href="#/einstellungen/telefon">
          <Phone aria-hidden="true" />
          Praxisnummer hinterlegen
        </a>
      )
    case 'terminportal':
    case 'videosprechstunde':
      return <AnbieterKnopf art={art} e={e} />
    case 'bericht':
      return (
        <a className="knopf" href="#/bericht">
          <Share2 aria-hidden="true" />
          Bericht teilen
        </a>
      )
    case '116117':
      return (
        <a className="knopf haupt" href="tel:116117">
          <PhoneCall aria-hidden="true" />
          <span>
            116117 anrufen
            <small>Außerhalb der Sprechzeiten</small>
          </span>
        </a>
      )
    case '112':
      return (
        <a className="knopf notruf" href="tel:112">
          <PhoneCall aria-hidden="true" />
          <span>
            112 anrufen
            <small>Bei akuter Lebensgefahr</small>
          </span>
        </a>
      )
  }
}
