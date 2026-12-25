import { useState } from 'react'
import { gehe } from '../App'
import { Auswahl, Titel } from '../components/Bausteine'
import { heute, tageZwischen } from '../logic/datum'
import { einordnen } from '../logic/einordnung'
import { beschwerdeName, regelwerk } from '../logic/regelwerk'
import type { AppDaten, BeschwerdeId, Beschwerden, Bewertung, Eintrag, WarnzeichenId } from '../logic/typen'

const FRAGEN: [keyof Bewertung, string][] = [
  ['haeufigkeit', 'Wie oft hatten Sie diese Beschwerde?'],
  ['schwere', 'Wie stark war sie, als sie am schlimmsten war?'],
  ['beeintraechtigung', 'Wie sehr hat Sie das im Alltag beeinträchtigt?'],
]

export function EintragScreen({ daten, sichern }: { daten: AppDaten; sichern: (d: AppDaten) => boolean }) {
  const [schritt, setSchritt] = useState(0)
  const [gewaehlt, setGewaehlt] = useState<BeschwerdeId[]>([])
  const [werte, setWerte] = useState<Partial<Record<BeschwerdeId, Partial<Bewertung>>>>({})
  const [warn, setWarn] = useState<Partial<Record<WarnzeichenId, boolean>>>({})
  const [fehler, setFehler] = useState('')

  // Feste Reihenfolge wie im Regelwerk, egal in welcher Reihenfolge angetippt wurde
  const ids = regelwerk.beschwerden.map((b) => b.id).filter((id) => gewaehlt.includes(id))
  const aktuell = ids[schritt - 1]
  const letzter = schritt === ids.length + 1

  const wechsle = (ziel: number) => {
    setFehler('')
    if (ziel < 0) gehe('heute')
    else setSchritt(ziel)
  }

  const weiter = () => {
    if (aktuell && FRAGEN.some(([feld]) => werte[aktuell]?.[feld] === undefined))
      return setFehler('Bitte beantworten Sie alle drei Fragen.')
    if (!letzter) return wechsle(schritt + 1)
    if (regelwerk.warnzeichen.some((w) => warn[w.id] === undefined)) return setFehler('Bitte beantworten Sie beide Fragen.')

    const datum = heute()
    const dosis = daten.dosen.at(-1)!
    const beschwerden = Object.fromEntries(ids.map((id) => [id, werte[id]])) as Beschwerden
    const warnzeichen = warn as Record<WarnzeichenId, boolean>
    const tageSeitErhoehung = tageZwischen(dosis.datum, datum)
    const { stufe, regel } = einordnen({
      beschwerden,
      warnzeichen,
      tageSeitErhoehung,
      vorherige: daten.eintraege.at(-1)?.beschwerden,
    })
    const eintrag: Eintrag = {
      id: String(Date.now()),
      datum,
      beschwerden,
      warnzeichen,
      dosis,
      tageSeitErhoehung,
      stufe,
      regel: regel?.id ?? null,
    }
    if (sichern({ ...daten, eintraege: [...daten.eintraege, eintrag] })) gehe(`ergebnis/${eintrag.id}`, true)
  }

  return (
    <form
      noValidate
      onChange={() => setFehler('')}
      onSubmit={(e) => {
        e.preventDefault()
        weiter()
      }}
    >
      <p className="klein">
        Schritt {schritt + 1} von {ids.length + 2}
      </p>
      <progress max={ids.length + 2} value={schritt + 1} aria-hidden="true" />

      {schritt === 0 && (
        <>
          <Titel key="wahl">Welche Beschwerden hatten Sie in den letzten sieben Tagen?</Titel>
          <p>Sie können mehrere auswählen. Ohne Beschwerden tippen Sie einfach auf „Weiter“.</p>
          <div className="optionen">
            {regelwerk.beschwerden.map((b) => (
              <label key={b.id} className="option">
                <input
                  type="checkbox"
                  checked={gewaehlt.includes(b.id)}
                  onChange={(e) => setGewaehlt(e.target.checked ? [...gewaehlt, b.id] : gewaehlt.filter((x) => x !== b.id))}
                />
                <span>{b.name}</span>
              </label>
            ))}
          </div>
        </>
      )}

      {aktuell && (
        <div key={aktuell}>
          <Titel>{beschwerdeName(aktuell)}</Titel>
          <p>Denken Sie an die letzten sieben Tage.</p>
          {FRAGEN.map(([feld, frage]) => (
            <Auswahl
              key={feld}
              frage={frage}
              name={`${aktuell}-${feld}`}
              optionen={regelwerk.skalen[feld].map((text, wert) => ({ wert, text }))}
              wert={werte[aktuell]?.[feld]}
              onChange={(wert) => setWerte({ ...werte, [aktuell]: { ...werte[aktuell], [feld]: wert } })}
            />
          ))}
        </div>
      )}

      {letzter && (
        <>
          <Titel key="warnzeichen">Noch zwei wichtige Fragen</Titel>
          {regelwerk.warnzeichen.map((w) => (
            <Auswahl
              key={w.id}
              kompakt
              frage={w.frage}
              name={w.id}
              optionen={[
                { wert: true, text: 'Ja' },
                { wert: false, text: 'Nein' },
              ]}
              wert={warn[w.id]}
              onChange={(wert) => setWarn({ ...warn, [w.id]: wert })}
            />
          ))}
        </>
      )}

      {fehler && (
        <p className="fehler" role="alert">
          {fehler}
        </p>
      )}
      <button className="haupt">{letzter ? 'Ergebnis anzeigen' : 'Weiter'}</button>
      <button type="button" onClick={() => wechsle(schritt - 1)}>
        {schritt === 0 ? 'Abbrechen' : 'Zurück'}
      </button>
    </form>
  )
}
