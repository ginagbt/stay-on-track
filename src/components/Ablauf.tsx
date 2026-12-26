import { ArrowLeft, Check, X } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'

/** Rahmen für Abläufe mit einer Frage pro Bildschirm: Eintrag und Einrichtung */
export function Ablauf(props: {
  nummer: number
  gesamt: number
  rueckwaerts: boolean
  zurueck?: () => void
  schliessen?: () => void
  children: ReactNode
}) {
  return (
    <>
      <div className="ablauf-kopf">
        {props.zurueck ? (
          <button type="button" className="icon-knopf" onClick={props.zurueck} aria-label="Zurück">
            <ArrowLeft aria-hidden="true" />
          </button>
        ) : (
          <span />
        )}
        <p>
          Schritt {props.nummer + 1} von {props.gesamt}
        </p>
        {props.schliessen ? (
          <button type="button" className="icon-knopf" onClick={props.schliessen} aria-label="Schließen">
            <X aria-hidden="true" />
          </button>
        ) : (
          <span />
        )}
      </div>
      <progress max={props.gesamt} value={props.nummer + 1} aria-hidden="true" />
      <div key={props.nummer} className={props.rueckwaerts ? 'schritt rueckwaerts' : 'schritt'}>
        {props.children}
      </div>
    </>
  )
}

/** Große Antwortfelder untereinander */
export function Antworten<T extends string | number | boolean>(props: {
  optionen: { wert: T; text: string }[]
  wert: T | undefined
  waehle: (wert: T) => void
}) {
  return (
    <div className="antworten">
      {props.optionen.map((o) => (
        <button key={String(o.wert)} type="button" className="antwort" aria-pressed={props.wert === o.wert} onClick={() => props.waehle(o.wert)}>
          <span>{o.text}</span>
          {props.wert === o.wert && <Check aria-hidden="true" />}
        </button>
      ))}
    </div>
  )
}

/** Schrittnummer mit Richtung. Nach einer Antwort geht es von selbst weiter, kurz gesperrt gegen Doppeltippen. */
export function useSchritte(start = 0) {
  const [stand, setStand] = useState({ nummer: start, rueckwaerts: false })
  const gesperrt = useRef(false)
  const gehe = (nummer: number) => setStand({ nummer, rueckwaerts: nummer < stand.nummer })
  return {
    ...stand,
    weiter: () => gehe(stand.nummer + 1),
    zurueck: () => {
      if (!gesperrt.current) gehe(stand.nummer - 1)
    },
    antworte: (merken: () => void) => {
      if (gesperrt.current) return
      gesperrt.current = true
      merken()
      setTimeout(() => {
        gehe(stand.nummer + 1)
        setTimeout(() => (gesperrt.current = false), 250)
      }, 180)
    },
  }
}
