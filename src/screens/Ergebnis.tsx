import { AnbieterHinweis } from '../components/Anbieter'
import { Aufklappen, BESCHWERDE_ICONS, StufenSymbol, Titel } from '../components/Bausteine'
import { KontaktWeg } from '../components/KontaktWeg'
import { formatDatum } from '../logic/datum'
import { hinweiseAufteilen, hinweiseFuer, type EinzelHinweis } from '../logic/einordnung'
import { beschwerdeName, regelQuelle, regelwerk } from '../logic/regelwerk'
import type { Einstellungen, Eintrag } from '../logic/typen'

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
              <li key={h.text}>
                {h.text}
                <small className="quelle">Quelle: {h.quelle}</small>
              </li>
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

  const warum = regel && (
    <section className="karte schmal">
      <Aufklappen titel="Warum diese Einordnung?">
        <p>{regel.begruendung}</p>
        <p className="neben">
          Regel {regel.id}. Quelle: {regelQuelle(regel.id, eintrag.dosis.wirkstoff)}
        </p>
      </Aufklappen>
    </section>
  )

  return (
    <>
      <section className={`karte ergebnis rand-${stufe}`}>
        <p className="neben">Eintrag vom {formatDatum(eintrag.datum)}</p>
        <StufenSymbol stufe={stufe} gross />
        <Titel>{text.name}</Titel>
        <p className="neben">Stufe {stufe} von 3</p>
        <p className="aussage">{(ohneBeschwerden && stufe === 1 && text.textOhneBeschwerden) || text.text}</p>
        {!ohneBeschwerden && text.zusatzMitBeschwerden && (
          <div className="ergebnis-zusatz">
            {text.zusatzMitBeschwerden.text}
            <small className="quelle">Quelle: {text.zusatzMitBeschwerden.quelle}</small>
          </div>
        )}
      </section>

      {/* Bei Stufe 3 kommen die Anrufknöpfe zuerst, die Begründung steht darunter */}
      {stufe !== 3 && warum}

      {bloecke.map(({ id, stattTipps }) => {
        const Icon = BESCHWERDE_ICONS[id]
        return (
          stattTipps && (
            <div key={id} className="hinweis">
              <Icon aria-hidden="true" />
              <div>
                {stattTipps.text}
                <small className="quelle">Quelle: {stattTipps.quelle}</small>
              </div>
            </div>
          )
        )
      })}

      {erste.length > 0 && (
        <section className="karte">
          <h2>Das kannst du selbst tun</h2>
          <HinweisGruppen hinweise={erste} />
          {weitere.length > 0 && (
            <Aufklappen titel="Weitere Hinweise">
              <HinweisGruppen hinweise={weitere} />
            </Aufklappen>
          )}
          {text.zusatz && <p>{text.zusatz}</p>}
          <p className="neben">{regelwerk.texte.kennzeichnung}.</p>
        </section>
      )}

      <section className="kontakte" aria-label="Kontakt">
        {text.kontakte.map((k) => (
          <KontaktWeg key={k} art={k} e={einstellungen} stufe={stufe} />
        ))}
        {text.kontakte.includes('terminportal') && <AnbieterHinweis e={einstellungen} />}
      </section>

      <p className="hinweis">{regelwerk.texte.dosisSatz}</p>
      {stufe === 3 && warum}
      <a className={stufe === 1 ? 'knopf haupt' : 'knopf'} href="#/heute">
        Fertig
      </a>
      <p className="neben">{regelwerk.texte.keineBeratung}</p>
    </>
  )
}
