import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode, type TouchEvent } from 'react'

const WISCHWEG = 80

/**
 * Feld, das von unten hereinfährt. Schließt per Wischen nach unten, Tippen daneben,
 * Schließen-Knopf oder Escape. Das Element <dialog> hält den Fokus im Feld.
 */
export function AuswahlFeld({ titel, schliessen, children }: { titel: string; schliessen: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const start = useRef<number | null>(null)
  const weg = useRef(0)

  useEffect(() => {
    const feld = ref.current!
    if (!feld.open) feld.showModal()
    return () => feld.close()
  }, [])

  const ausblenden = () => {
    const feld = ref.current!
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return schliessen()
    feld.classList.add('geht')
    feld.style.transform = 'translateY(100%)'
    setTimeout(schliessen, 200)
  }

  const beginn = (e: TouchEvent) => {
    // Nur wischen, wenn der Inhalt ganz oben steht, sonst wird normal gescrollt
    start.current = ref.current!.scrollTop <= 0 ? e.touches[0].clientY : null
    weg.current = 0
  }
  const bewegung = (e: TouchEvent) => {
    if (start.current === null) return
    weg.current = Math.max(0, e.touches[0].clientY - start.current)
    ref.current!.style.transform = weg.current ? `translateY(${weg.current}px)` : ''
  }
  const ende = () => {
    if (start.current === null) return
    start.current = null
    if (weg.current > WISCHWEG) ausblenden()
    else ref.current!.style.transform = ''
  }

  return (
    <dialog
      ref={ref}
      className="feld-unten"
      aria-labelledby="feld-titel"
      onCancel={(e) => {
        e.preventDefault()
        ausblenden()
      }}
      onClick={(e) => e.target === ref.current && ausblenden()}
      onTouchStart={beginn}
      onTouchMove={bewegung}
      onTouchEnd={ende}
      onTouchCancel={ende}
    >
      <div className="feld-inhalt">
        <span className="griff" aria-hidden="true" />
        <div className="feld-kopf">
          <h2 id="feld-titel">{titel}</h2>
          <button type="button" className="icon-knopf" onClick={ausblenden} aria-label="Schließen">
            <X aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
