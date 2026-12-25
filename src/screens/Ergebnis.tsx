import { Titel } from '../components/Bausteine'
import { formatDatum } from '../logic/datum'
import { hinweiseFuer } from '../logic/einordnung'
import { telLink } from '../logic/kontakt'
import { beschwerdeName, regelwerk, type Kontakt } from '../logic/regelwerk'
import type { Einstellungen, Eintrag } from '../logic/typen'

function KontaktWeg({ art, e, dringend }: { art: Kontakt; e: Einstellungen; dringend: boolean }) {
  const extern = { target: '_blank', rel: 'noopener noreferrer' }
  switch (art) {
    case 'praxis':
      return e.praxisTelefon ? (
        <a className={dringend ? 'knopf haupt' : 'knopf'} href={telLink(e.praxisTelefon)}>
          Eigene Praxis anrufen
          <small>{e.praxisTelefon}</small>
        </a>
      ) : (
        <p>
          Rufen Sie Ihre eigene Praxis an. <a href="#/einstellungen">Telefonnummer hinterlegen</a>
        </p>
      )
    case 'terminportal':
      return e.terminportal ? (
        <a className="knopf" href={e.terminportal} {...extern}>
          Terminportal öffnen
        </a>
      ) : null
    case 'videosprechstunde':
      return e.videosprechstunde ? (
        <a className="knopf" href={e.videosprechstunde} {...extern}>
          Videosprechstunde öffnen
        </a>
      ) : null
    case 'bericht':
      return (
        <a className="knopf" href="#/bericht">
          Bericht teilen
        </a>
      )
    case '116117':
      return (
        <a className="knopf haupt" href="tel:116117">
          116117 anrufen
          <small>Außerhalb der Sprechzeiten</small>
        </a>
      )
    case '112':
      return (
        <a className="knopf notruf" href="tel:112">
          112 anrufen
          <small>Bei akuter Lebensgefahr</small>
        </a>
      )
  }
}

export function Ergebnis({ eintrag, einstellungen }: { eintrag: Eintrag; einstellungen: Einstellungen }) {
  const { stufe } = eintrag
  const text = regelwerk.stufen[stufe]
  const regel = regelwerk.regeln.find((r) => r.id === eintrag.regel)
  const hinweise = hinweiseFuer(stufe, eintrag.beschwerden)
  const ohneBeschwerden = Object.keys(eintrag.beschwerden).length === 0

  const kontakt = (
    <section>
      <h2>Kontakt</h2>
      {text.kontakte.map((k) => (
        <KontaktWeg key={k} art={k} e={einstellungen} dringend={stufe === 3} />
      ))}
    </section>
  )

  return (
    <>
      <p className="klein">Eintrag vom {formatDatum(eintrag.datum)}</p>
      <section className={`ergebnis rand-${stufe}`}>
        <div className="ampel" aria-hidden="true">
          {([3, 2, 1] as const).map((s) => (
            <span key={s} className={s === stufe ? `licht stufe-${s}` : 'licht'} />
          ))}
        </div>
        <div>
          <Titel>
            Stufe {stufe}: {text.name}
          </Titel>
          <p className="gross">{(ohneBeschwerden && stufe === 1 && text.textOhneBeschwerden) || text.text}</p>
        </div>
      </section>
      {/* Bei Warnzeichen stehen die Kontaktwege ganz oben */}
      {stufe === 3 && kontakt}
      {regel && (
        <p>
          <strong>Warum diese Stufe?</strong> {regel.begruendung} <span className="quelle">Quelle: {regel.quelle}</span>
        </p>
      )}
      <p className="hinweis">{regelwerk.texte.dosisSatz}</p>

      {hinweise.length > 0 && (
        <section>
          <h2>Das können Sie selbst tun</h2>
          {hinweise.map((h) => (
            <div key={h.id} className="karte">
              <h3>{h.id === 'allgemein' ? 'Allgemein' : beschwerdeName(h.id)}</h3>
              {h.texte.length > 0 ? (
                <ul>
                  {h.texte.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              ) : (
                <p>{regelwerk.texte.nurAllgemein}</p>
              )}
              <p className="quelle">
                {regelwerk.texte.kennzeichnung}. Quelle: {h.quelle}
              </p>
            </div>
          ))}
          {text.zusatz && <p className="gross">{text.zusatz}</p>}
        </section>
      )}

      {stufe < 3 && kontakt}
      <p className="klein">{regelwerk.texte.keineBeratung}</p>
    </>
  )
}
