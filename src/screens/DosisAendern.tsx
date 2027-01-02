import { Info } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Auswahl, DosisHinweis, Titel } from '../components/Bausteine'
import { Strecke } from '../components/Strecke'
import { formatDatum, heute } from '../logic/datum'
import { mitDosen } from '../logic/eintrag'
import { formatMg, wirkstoffVon } from '../logic/regelwerk'
import type { AppDaten } from '../logic/typen'

export function DosisAendern({ daten, sichern }: { daten: AppDaten; sichern: (d: AppDaten) => boolean }) {
  const [aktuell] = useState(daten.dosen.at(-1)!)
  const [mg, setMg] = useState<number>()
  const [datum, setDatum] = useState(heute())
  const [fehler, setFehler] = useState('')
  const [fertig, setFertig] = useState(false)
  const wirkstoff = wirkstoffVon(aktuell.wirkstoff)
  // Höher oder niedriger: Beides kann ärztlich festgelegt werden
  const andere = wirkstoff.dosisstufenMg.filter((m) => m !== aktuell.mg)

  if (fertig)
    return (
      <>
        <Titel key="fertig">Neue Dosis gespeichert</Titel>
        <section className="karte">
          <h2>Deine bisherigen Dosisstufen</h2>
          <p>
            {wirkstoff.name} {formatMg(mg!)}, seit {formatDatum(datum)}
          </p>
          <Strecke dosen={daten.dosen} wirkstoff={wirkstoff.id} />
        </section>
        {/* Der Hinweis beschreibt nur die Zeit nach einer Erhöhung */}
        {mg! > aktuell.mg && <DosisHinweis />}
        <a className="knopf haupt" href="#/start">
          Alles klar
        </a>
      </>
    )

  const absenden = (e: FormEvent) => {
    e.preventDefault()
    if (mg === undefined) return setFehler('Bitte wähle deine neue Dosisstufe aus.')
    if (!datum || datum > heute()) return setFehler('Bitte gib ein Datum an, das nicht in der Zukunft liegt.')
    if (datum < aktuell.datum) return setFehler(`Bitte gib ein Datum ab dem ${formatDatum(aktuell.datum)} an. Seitdem gilt deine bisherige Dosis.`)
    // Liegt das Datum zurück, zählen die Einträge danach ab der neuen Dosis
    if (sichern(mitDosen(daten, [...daten.dosen, { wirkstoff: aktuell.wirkstoff, mg, datum }], (x) => x.datum > datum))) setFertig(true)
  }

  return (
    <form onSubmit={absenden} onChange={() => setFehler('')} noValidate>
      <Titel key="eingabe">Neue Dosis eintragen</Titel>
      <p className="neben">
        Bisher: {wirkstoff.name} {formatMg(aktuell.mg)}, seit {formatDatum(aktuell.datum)}
      </p>
      <p className="hinweis">
        <Info aria-hidden="true" />
        Trag hier nur eine Dosis ein, die deine Ärztin oder dein Arzt festgelegt hat.
      </p>
      <section className="karte">
        <Auswahl
          kompakt
          frage="Neue Dosisstufe"
          name="dosis"
          optionen={andere.map((m) => ({ wert: m, text: formatMg(m) }))}
          wert={mg}
          onChange={setMg}
        />
        <label className="feld">
          Datum der Änderung
          <input type="date" value={datum} min={aktuell.datum} max={heute()} onChange={(e) => setDatum(e.target.value)} />
        </label>
      </section>
      {fehler && (
        <p className="fehler" role="alert">
          {fehler}
        </p>
      )}
      <button className="haupt">Speichern</button>
      <a className="knopf" href="#/start">
        Abbrechen
      </a>
    </form>
  )
}
