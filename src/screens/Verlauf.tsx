import { StufenMarke, Titel } from '../components/Bausteine'
import { Verlaufsbild } from '../components/Verlaufsbild'
import { formatDatum, tageZwischen } from '../logic/datum'
import { beschwerdeName, formatMg, regelwerk, wirkstoffVon } from '../logic/regelwerk'
import type { AppDaten, Dosis, Eintrag } from '../logic/typen'

export function Verlauf({ daten, sichern }: { daten: AppDaten; sichern: (d: AppDaten) => boolean }) {
  const { eintraege, dosen } = daten
  const vorgekommen = regelwerk.beschwerden.filter((b) => eintraege.some((e) => e.beschwerden[b.id]))
  const woche = (datum: string) => Math.floor(tageZwischen(dosen[0].datum, datum) / 7) + 1

  // Dosiserhöhungen und Einträge gemeinsam, das Neueste zuerst. Am selben Tag steht die Dosis unter dem Eintrag.
  const liste: { datum: string; eintrag?: Eintrag; dosis?: Dosis }[] = [
    ...dosen.map((dosis) => ({ datum: dosis.datum, dosis })),
    ...eintraege.map((eintrag) => ({ datum: eintrag.datum, eintrag })),
  ]
    .sort((a, b) => a.datum.localeCompare(b.datum))
    .reverse()

  const loesche = (e: Eintrag) => {
    if (confirm(`Eintrag vom ${formatDatum(e.datum)} löschen?`)) sichern({ ...daten, eintraege: eintraege.filter((x) => x.id !== e.id) })
  }

  return (
    <>
      <Titel>Verlauf</Titel>
      {eintraege.length === 0 && <p>Sie haben noch keine Beschwerden eingetragen.</p>}
      {vorgekommen.length > 0 && (
        <section className="karte">
          <h2>Schwere je Beschwerde</h2>
          <p className="klein legende">
            <span className="legende-linie" aria-hidden="true" /> Gestrichelte Linie: Beginn einer Dosisstufe
          </p>
          {vorgekommen.map((b) => (
            <Verlaufsbild key={b.id} daten={daten} beschwerde={b.id} />
          ))}
        </section>
      )}
      <h2>Alle Einträge</h2>
      <ul className="liste">
        {liste.map(({ datum, eintrag, dosis }) =>
          dosis ? (
            <li key={`dosis-${datum}`} className="dosis-zeile">
              <strong>
                {wirkstoffVon(dosis.wirkstoff).name} {formatMg(dosis.mg)}
              </strong>{' '}
              seit {formatDatum(datum)}
            </li>
          ) : (
            <li key={eintrag!.id} className="karte">
              <p className="klein">
                {formatDatum(datum)}
                {woche(datum) > 0 && `, Therapiewoche ${woche(datum)}`}
              </p>
              <StufenMarke stufe={eintrag!.stufe} />
              <p>
                {regelwerk.beschwerden
                  .filter((b) => eintrag!.beschwerden[b.id])
                  .map((b) => `${beschwerdeName(b.id)}: ${regelwerk.skalen.schwere[eintrag!.beschwerden[b.id]!.schwere]}`)
                  .join(', ') || 'Keine Beschwerden'}
              </p>
              <div className="aktionen">
                <a href={`#/ergebnis/${eintrag!.id}`}>Ergebnis ansehen</a>
                <button type="button" className="textknopf" onClick={() => loesche(eintrag!)}>
                  Löschen
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
    </>
  )
}
