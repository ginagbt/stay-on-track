import { useState, type FormEvent } from 'react'
import { Auswahl, Titel } from '../components/Bausteine'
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
        <Titel key="fertig">Neue Dosis gespeichert</Titel>
        <p>
          {wirkstoff.name} {formatMg(mg!)}, seit {formatDatum(datum)}
        </p>
        <p className="hinweis gross">{regelwerk.texte.dosiserhoehung}</p>
        <a className="knopf haupt" href="#/heute">
          Weiter
        </a>
      </>
    )

  const absenden = (e: FormEvent) => {
    e.preventDefault()
    if (mg === undefined) return setFehler('Bitte wählen Sie die neue Dosisstufe aus.')
    if (!datum || datum > heute()) return setFehler('Bitte geben Sie ein Datum an, das nicht in der Zukunft liegt.')
    if (datum <= aktuell.datum) return setFehler(`Das Datum muss nach dem ${formatDatum(aktuell.datum)} liegen.`)
    if (sichern({ ...daten, dosen: [...daten.dosen, { wirkstoff: aktuell.wirkstoff, mg, datum }] })) setFertig(true)
  }

  return (
    <form onSubmit={absenden} onChange={() => setFehler('')} noValidate>
      <Titel key="eingabe">Dosis erhöht</Titel>
      <p>
        Bisher: {wirkstoff.name} {formatMg(aktuell.mg)}, seit {formatDatum(aktuell.datum)}
      </p>
      <p className="hinweis">Tragen Sie nur eine Erhöhung ein, die Ihre Ärztin oder Ihr Arzt festgelegt hat.</p>
      {hoehere.length === 0 ? (
        <p>In dieser App gibt es für {wirkstoff.name} keine höhere Dosisstufe.</p>
      ) : (
        <>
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
