import { CalendarDays, Phone, PhoneCall, Share2, Video } from 'lucide-react'
import { Aufklappen, BESCHWERDE_ICONS, StufenSymbol, Titel } from '../components/Bausteine'
import { formatDatum } from '../logic/datum'
import { hinweiseAufteilen, hinweiseFuer, type EinzelHinweis } from '../logic/einordnung'
import { telLink } from '../logic/kontakt'
import { beschwerdeName, regelwerk, type Kontakt } from '../logic/regelwerk'
import type { Einstellungen, Eintrag, Stufe } from '../logic/typen'

const hinweisName = (id: EinzelHinweis['id']) => (id === 'allgemein' ? 'Allgemein' : beschwerdeName(id))

function KontaktWeg({ art, e, stufe }: { art: Kontakt; e: Einstellungen; stufe: Stufe }) {
  const extern = { target: '_blank', rel: 'noopener noreferrer' }
  switch (art) {
    case 'praxis':
      return e.praxisTelefon ? (
        <a className={stufe === 1 ? 'knopf' : 'knopf haupt'} href={telLink(e.praxisTelefon)}>
          <Phone aria-hidden="true" />
          <span>
            Eigene Praxis anrufen
            <small>{e.praxisTelefon}</small>
          </span>
        </a>
      ) : (
        <p>
          Ruf deine eigene Praxis an. <a href="#/einstellungen">Telefonnummer hinterlegen</a>
        </p>
      )
    case 'terminportal':
      return e.terminportal ? (
        <a className="knopf" href={e.terminportal} {...extern}>
          <CalendarDays aria-hidden="true" />
          Terminportal öffnen
        </a>
      ) : null
    case 'videosprechstunde':
      return e.videosprechstunde ? (
        <a className="knopf" href={e.videosprechstunde} {...extern}>
          <Video aria-hidden="true" />
          Videosprechstunde öffnen
        </a>
      ) : null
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

function HinweisListe({ hinweise }: { hinweise: EinzelHinweis[] }) {
  return (
    <ul className="hinweise">
      {hinweise.map((h) => {
        const Icon = BESCHWERDE_ICONS[h.id]
        return (
          <li key={h.id + h.text}>
            <span className="icon-kreis">
              <Icon aria-hidden="true" />
            </span>
            <p>
              <span className="neben">{hinweisName(h.id)}</span>
              {h.text}
            </p>
          </li>
        )
      })}
    </ul>
  )
}

export function Ergebnis({ eintrag, einstellungen }: { eintrag: Eintrag; einstellungen: Einstellungen }) {
  const { stufe } = eintrag
  const text = regelwerk.stufen[stufe]
  const regel = regelwerk.regeln.find((r) => r.id === eintrag.regel)
  const bloecke = hinweiseFuer(stufe, eintrag.beschwerden)
  const { erste, weitere } = hinweiseAufteilen(bloecke)
  const ohneBeschwerden = Object.keys(eintrag.beschwerden).length === 0

  return (
    <>
      <p className="neben">Eintrag vom {formatDatum(eintrag.datum)}</p>
      <section className={`karte ergebnis rand-${stufe}`}>
        <StufenSymbol stufe={stufe} gross />
        <div>
          <Titel>{text.name}</Titel>
          <p className="neben">Stufe {stufe} von 3</p>
        </div>
        <p className="aussage">{(ohneBeschwerden && stufe === 1 && text.textOhneBeschwerden) || text.text}</p>
      </section>

      {erste.length > 0 && (
        <section className="karte">
          <h2>Das kannst du selbst tun</h2>
          <HinweisListe hinweise={erste} />
          {weitere.length > 0 && (
            <Aufklappen titel="Weitere Hinweise">
              <HinweisListe hinweise={weitere} />
            </Aufklappen>
          )}
          <p className="neben">{regelwerk.texte.kennzeichnung}.</p>
          <Aufklappen titel="Quellen">
            <ul className="neben">
              {bloecke.map((b) => (
                <li key={b.id}>
                  {hinweisName(b.id)}: {b.quelle}
                </li>
              ))}
            </ul>
          </Aufklappen>
        </section>
      )}
      {text.zusatz && erste.length > 0 && <p>{text.zusatz}</p>}

      <section className="kontakte" aria-label="Kontakt">
        {text.kontakte.map((k) => (
          <KontaktWeg key={k} art={k} e={einstellungen} stufe={stufe} />
        ))}
      </section>

      <p className="hinweis">{regelwerk.texte.dosisSatz}</p>
      {regel && (
        <Aufklappen titel="Warum diese Einordnung?">
          <p>{regel.begruendung}</p>
          <p className="neben">Quelle: {regel.quelle}</p>
        </Aufklappen>
      )}
      {stufe === 1 && (
        <a className="knopf haupt" href="#/heute">
          Fertig
        </a>
      )}
      <p className="neben">{regelwerk.texte.keineBeratung}</p>
    </>
  )
}
