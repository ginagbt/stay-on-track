import { useEffect, useRef, type ReactNode } from 'react'
import { regelwerk } from '../logic/regelwerk'
import type { Stufe } from '../logic/typen'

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

export function Auswahl<T extends string | number | boolean>(props: {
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
          <label key={String(o.wert)} className="option">
            <input type="radio" name={props.name} checked={props.wert === o.wert} onChange={() => props.onChange(o.wert)} />
            <span>{o.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function StufenMarke({ stufe }: { stufe: Stufe }) {
  return (
    <span className="stufen-marke">
      <span className={`punkt stufe-${stufe}`} aria-hidden="true" />
      Stufe {stufe}: {regelwerk.stufen[stufe].name}
    </span>
  )
}
