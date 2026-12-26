import type { ReactNode } from 'react'
import { AuswahlFeld } from './AuswahlFeld'

/** Kurze Rückfrage im Feld von unten. Abbrechen steht immer links, die Handlung rechts. */
export function Rueckfrage(props: {
  frage: string
  ja: string
  nein?: string
  gefahr?: boolean
  bestaetigt: () => void
  schliessen: () => void
  children?: ReactNode
}) {
  return (
    <AuswahlFeld titel={props.frage} schliessen={props.schliessen}>
      {props.children}
      <div className="nebeneinander">
        <button type="button" onClick={props.schliessen}>
          {props.nein ?? 'Abbrechen'}
        </button>
        <button type="button" className={props.gefahr ? 'gefahr' : 'haupt'} onClick={props.bestaetigt}>
          {props.ja}
        </button>
      </div>
    </AuswahlFeld>
  )
}
