import { Check, ChevronDown, CircleAlert, Contrast, Droplets, Flame, Hourglass, Info, Leaf, Toilet, Waves, Zap, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { regelwerk } from '../logic/regelwerk'
import type { BeschwerdeId, Stufe } from '../logic/typen'

export const BESCHWERDE_ICONS: Record<BeschwerdeId | 'allgemein', LucideIcon> = {
  uebelkeit: Waves,
  erbrechen: Droplets,
  durchfall: Toilet,
  verstopfung: Hourglass,
  sodbrennen: Flame,
  bauchschmerzen: Zap,
  allgemein: Leaf,
}
const STUFEN_ICONS: Record<Stufe, LucideIcon> = { 1: Check, 2: Contrast, 3: CircleAlert }

/** Überschrift, die beim Öffnen nach oben scrollt und Vorleseprogrammen den neuen Screen ansagt */
export function Titel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    scrollTo(0, 0)
    ref.current?.focus({ preventScroll: true })
  }, [])
  return (
    <h1 ref={ref} tabIndex={-1}>
      {children}
    </h1>
  )
}

export function Auswahl<T extends string | number>(props: {
  frage: string
  name: string
  optionen: { wert: T; text: string }[]
  wert: T | undefined
  onChange: (wert: T) => void
  kompakt?: boolean
}) {
  return (
    <fieldset>
      <legend>{props.frage}</legend>
      <div className={props.kompakt ? 'optionen kompakt' : 'optionen'}>
        {props.optionen.map((o) => (
          <label key={o.wert} className="option">
            <input type="radio" name={props.name} checked={props.wert === o.wert} onChange={() => props.onChange(o.wert)} />
            <span>{o.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Aufklappen({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <details>
      <summary>
        {titel}
        <ChevronDown aria-hidden="true" />
      </summary>
      {children}
    </details>
  )
}

/** Kleine Zeile „Quelle“, der Text dazu erscheint erst nach dem Antippen */
export function Quelle({ children }: { children: ReactNode }) {
  const [offen, setOffen] = useState(false)
  return (
    <>
      <button type="button" className="quelle-link" aria-expanded={offen} onClick={() => setOffen(!offen)}>
        Quelle
      </button>
      {offen && <small className="quelle">{children}</small>}
    </>
  )
}

export function DosisHinweis() {
  const { text, quelle } = regelwerk.texte.dosiserhoehung
  return (
    <div className="hinweis mit-quelle">
      <Info aria-hidden="true" />
      <div>
        <p>{text}</p>
        <Aufklappen titel="Quelle">
          <p className="neben">
            {regelwerk.texte.kennzeichnung}. {quelle}
          </p>
        </Aufklappen>
      </div>
    </div>
  )
}

/** Farbkreis der Stufe. Nur der große im Ergebnis und in der Warnkarte trägt ein Symbol. Das Wort steht daneben, in der Legende oder als Vorlesetext. */
export function StufenSymbol({ stufe, gross }: { stufe: Stufe; gross?: boolean }) {
  const Icon = STUFEN_ICONS[stufe]
  return (
    <span className={`stufen-symbol stufe-${stufe}${gross ? ' gross' : ''}`} aria-hidden="true">
      {gross && <Icon />}
    </span>
  )
}

export function StufenAbzeichen({ stufe }: { stufe: Stufe }) {
  return (
    <span className="abzeichen">
      <StufenSymbol stufe={stufe} />
      {regelwerk.stufen[stufe].name}
    </span>
  )
}

export function AppSymbol() {
  return (
    <svg className="app-symbol" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="24" className="app-symbol-grund" />
      <path d="M12 24h24" className="app-symbol-linie" />
      <circle cx="28" cy="24" r="6" className="app-symbol-punkt" />
    </svg>
  )
}
