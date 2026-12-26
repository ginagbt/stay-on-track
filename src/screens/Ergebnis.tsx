import { AnbieterHinweis } from '../components/Anbieter'
import { Aufklappen, BESCHWERDE_ICONS, StufenSymbol, Titel } from '../components/Bausteine'
import { KontaktWeg } from '../components/KontaktWeg'
import { formatDatum } from '../logic/datum'
import { hinweiseAufteilen, hinweiseFuer, type EinzelHinweis } from '../logic/einordnung'
import { beschwerdeName, regelwerk } from '../logic/regelwerk'
import type { Einstellungen, Eintrag } from '../logic/typen'

const hinweisName = (id: EinzelHinweis['id']) => (id === 'allgemein' ? 'Allgemein' : beschwerdeName(id))

/** Gruppiert nach Beschwerde, allgemeine Hinweise stehen getrennt am Ende */
function HinweisGruppen({ hinweise }: { hinweise: EinzelHinweis[] }) {
  const reihenfolge = [...regelwerk.beschwerden.map((b) => b.id), 'allgemein' as const]
  return reihenfolge.filter((id) => hinweise.some((h) => h.id === id)).map((id) => {
    const Icon = BESCHWERDE_ICONS[id]
    return (
      <div key={id} className="hinweise">
        <h3>
          <Icon aria-hidden="true" />
          {id === 'allgemein' ? 'Allgemein' : `Bei ${beschwerdeName(id)}`}
        </h3>
        <ul>
          {hinweise
            .filter((h) => h.id === id)
            .map((h) => (
              <li key={h.text}>{h.text}</li>
            ))}
        </ul>
      </div>
    )
  })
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
          <HinweisGruppen hinweise={erste} />
          {weitere.length > 0 && (
            <Aufklappen titel="Weitere Hinweise">
              <HinweisGruppen hinweise={weitere} />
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
        {text.kontakte.includes('terminportal') && <AnbieterHinweis e={einstellungen} />}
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
