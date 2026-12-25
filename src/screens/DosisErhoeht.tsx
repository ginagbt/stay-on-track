import { Info } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Auswahl, Titel } from '../components/Bausteine'
import { Strecke } from '../components/Strecke'
import { formatDatum, heute, plusTage } from '../logic/datum'
import { formatMg, regelwerk, wirkstoffVon } from '../logic/regelwerk'
import type { AppDaten } from '../logic/typen'

export function DosisErhoeht({ daten, sichern }: { daten: AppDaten; sichern: (d: AppDaten) => boolean }) {
  const [aktuell] = useState(daten.dosen.at(-1)!)
  const [mg, setMg] = useState<number>()
  const [datum, setDatum] = useState(heute())
  const [fehler, setFehler] = useState('')
  const [fertig, setFertig] = useState(false)
  const wirkstoff = wirkstoffVon(aktuell.wirkstoff)
  const hoehere = wirkstoff.dosisstufenMg.filter((m) => m > aktuell.mg)

  if (fertig)
    return (
      <>
        <Titel key="fertig">Neue Stufe gespeichert</Titel>
        <section className="karte">
          <p>
            {wirkstoff.name} {formatMg(mg!)}, seit {formatDatum(datum)}
          </p>
          <Strecke wirkstoff={wirkstoff.id} aktuell={mg!} />
        </section>
        <p className="hinweis">
          <Info aria-hidden="true" />
          {regelwerk.texte.dosiserhoehung}
        </p>
        <a className="knopf haupt" href="#/heute">
          Alles klar
        </a>
      </>
    )

  const absenden = (e: FormEvent) => {
    e.preventDefault()
    if (mg === undefined) return setFehler('Bitte wähle deine neue Dosisstufe aus.')
    if (!datum || datum > heute()) return setFehler('Bitte gib ein Datum an, das nicht in der Zukunft liegt.')
    if (datum <= aktuell.datum) return setFehler(`Bitte gib ein Datum nach dem ${formatDatum(aktuell.datum)} an.`)
    if (sichern({ ...daten, dosen: [...daten.dosen, { wirkstoff: aktuell.wirkstoff, mg, datum }] })) setFertig(true)
  }

  return (
    <form onSubmit={absenden} onChange={() => setFehler('')} noValidate>
      <Titel key="eingabe">Dosis erhöht</Titel>
      <p className="neben">
        Bisher: {wirkstoff.name} {formatMg(aktuell.mg)}, seit {formatDatum(aktuell.datum)}
      </p>
      <p className="hinweis">
        <Info aria-hidden="true" />
        Trag hier nur eine Erhöhung ein, die deine Ärztin oder dein Arzt festgelegt hat.
      </p>
      {hoehere.length === 0 ? (
        <p>In dieser App gibt es für {wirkstoff.name} keine höhere Dosisstufe.</p>
      ) : (
        <>
          <section className="karte">
            <Auswahl
              kompakt
              frage="Neue Dosisstufe"
              name="dosis"
              optionen={hoehere.map((m) => ({ wert: m, text: formatMg(m) }))}
              wert={mg}
              onChange={setMg}
            />
            <label className="feld">
              Datum der Erhöhung
              <input type="date" value={datum} min={plusTage(aktuell.datum, 1)} max={heute()} onChange={(e) => setDatum(e.target.value)} />
            </label>
          </section>
          {fehler && (
            <p className="fehler" role="alert">
              {fehler}
            </p>
          )}
          <button className="haupt">Speichern</button>
        </>
      )}
      <a className="knopf" href="#/heute">
        Abbrechen
      </a>
    </form>
  )
}
