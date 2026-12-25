import { ArrowLeft, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { gehe } from '../App'
import { BESCHWERDE_ICONS, Titel } from '../components/Bausteine'
import { neuerEintrag } from '../logic/eintrag'
import { beschwerdeName, regelwerk } from '../logic/regelwerk'
import type { AppDaten, BeschwerdeId, Beschwerden, Bewertung, Warnzeichen, WarnzeichenId } from '../logic/typen'

const FRAGEN: { feld: keyof Bewertung; frage: (name: string) => string }[] = [
  { feld: 'haeufigkeit', frage: (name) => `Wie oft hattest du ${name}?` },
  { feld: 'schwere', frage: () => 'Wie stark war es im schlimmsten Moment?' },
  { feld: 'beeintraechtigung', frage: () => 'Wie sehr hat dich das im Alltag beeinträchtigt?' },
]

type Schritt = { art: 'auswahl' } | { art: 'skala'; id: BeschwerdeId; frage: (typeof FRAGEN)[number] } | { art: 'warnzeichen'; id: WarnzeichenId; frage: string }

export function EintragScreen({ daten, sichern }: { daten: AppDaten; sichern: (d: AppDaten) => boolean }) {
  const [nummer, setNummer] = useState(0)
  const [gewaehlt, setGewaehlt] = useState<BeschwerdeId[]>([])
  const [werte, setWerte] = useState<Partial<Record<BeschwerdeId, Partial<Bewertung>>>>({})
  const [warn, setWarn] = useState<Partial<Warnzeichen>>({})
  const gesperrt = useRef(false)

  // Feste Reihenfolge wie im Regelwerk, egal in welcher Reihenfolge angetippt wurde
  const ids = regelwerk.beschwerden.map((b) => b.id).filter((id) => gewaehlt.includes(id))
  const schritte: Schritt[] = [
    { art: 'auswahl' },
    ...ids.flatMap((id) => FRAGEN.map((frage) => ({ art: 'skala' as const, id, frage }))),
    ...regelwerk.warnzeichen.map((w) => ({ art: 'warnzeichen' as const, ...w })),
  ]
  const schritt = schritte[nummer]
  const letzter = nummer === schritte.length - 1

  const zurueck = () => {
    if (gesperrt.current) return
    if (nummer === 0) gehe('heute')
    else setNummer(nummer - 1)
  }

  /** Merkt die Antwort und geht weiter. Kurz gesperrt, damit ein Doppeltipp nicht die nächste Frage beantwortet. */
  const antworte = (id: BeschwerdeId, feld: keyof Bewertung, wert: number) => {
    if (gesperrt.current) return
    gesperrt.current = true
    setWerte({ ...werte, [id]: { ...werte[id], [feld]: wert } })
    setTimeout(() => {
      setNummer(nummer + 1)
      setTimeout(() => (gesperrt.current = false), 250)
    }, 180)
  }

  const weiter = () => {
    if (!letzter) return setNummer(nummer + 1)
    const beschwerden = Object.fromEntries(ids.map((id) => [id, werte[id]])) as Beschwerden
    const eintrag = neuerEintrag(daten, beschwerden, warn as Warnzeichen)
    if (sichern({ ...daten, eintraege: [...daten.eintraege, eintrag] })) gehe(`ergebnis/${eintrag.id}`, true)
  }

  const Icon = schritt.art === 'skala' ? BESCHWERDE_ICONS[schritt.id] : null
  return (
    <>
      <div className="ablauf-kopf">
        <button type="button" className="icon-knopf" onClick={zurueck} aria-label="Zurück">
          <ArrowLeft aria-hidden="true" />
        </button>
        <p>
          Schritt {nummer + 1} von {schritte.length}
        </p>
        <button type="button" className="icon-knopf" onClick={() => gehe('heute')} aria-label="Abbrechen">
          <X aria-hidden="true" />
        </button>
      </div>
      <progress max={schritte.length} value={nummer + 1} aria-hidden="true" />

      <div key={nummer} className="schritt">
        {schritt.art === 'auswahl' && (
          <>
            <Titel>Welche Beschwerden hattest du in den letzten sieben Tagen?</Titel>
            <p className="neben">Du kannst mehrere Beschwerden antippen.</p>
            <div className="beschwerden">
              {regelwerk.beschwerden.map((b) => {
                const BIcon = BESCHWERDE_ICONS[b.id]
                const an = gewaehlt.includes(b.id)
                return (
                  <button
                    key={b.id}
                    type="button"
                    className="antwort"
                    aria-pressed={an}
                    onClick={() => setGewaehlt(an ? gewaehlt.filter((x) => x !== b.id) : [...gewaehlt, b.id])}
                  >
                    <BIcon aria-hidden="true" />
                    {b.name}
                  </button>
                )
              })}
            </div>
            <button type="button" className="haupt" onClick={weiter}>
              {ids.length > 0 ? 'Weiter' : 'Weiter ohne Beschwerden'}
            </button>
          </>
        )}

        {schritt.art === 'skala' && Icon && (
          <>
            <p className="thema">
              <Icon aria-hidden="true" />
              {beschwerdeName(schritt.id)}
            </p>
            <Titel>{schritt.frage.frage(beschwerdeName(schritt.id))}</Titel>
            <p className="neben">In den letzten sieben Tagen</p>
            <div className="antworten">
              {regelwerk.skalen[schritt.frage.feld].map((text, wert) => (
                <button
                  key={text}
                  type="button"
                  className="antwort"
                  aria-pressed={werte[schritt.id]?.[schritt.frage.feld] === wert}
                  onClick={() => antworte(schritt.id, schritt.frage.feld, wert)}
                >
                  {text}
                </button>
              ))}
            </div>
          </>
        )}

        {schritt.art === 'warnzeichen' && (
          <>
            <Titel>{schritt.frage}</Titel>
            <div className="antworten">
              {[true, false].map((wert) => (
                <button
                  key={String(wert)}
                  type="button"
                  className="antwort"
                  aria-pressed={warn[schritt.id] === wert}
                  onClick={() => setWarn({ ...warn, [schritt.id]: wert })}
                >
                  {wert ? 'Ja' : 'Nein'}
                </button>
              ))}
            </div>
            {/* Hier bewusst mit Bestätigung, weil die Antwort über Stufe 3 entscheidet */}
            <button type="button" className="haupt" disabled={warn[schritt.id] === undefined} onClick={weiter}>
              {letzter ? 'Ergebnis anzeigen' : 'Weiter'}
            </button>
          </>
        )}
      </div>
    </>
  )
}
