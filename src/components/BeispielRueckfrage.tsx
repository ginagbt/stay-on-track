import { wirkstoffVon } from '../logic/regelwerk'
import type { WirkstoffId } from '../logic/typen'
import { Rueckfrage } from './Rueckfrage'

/** Dieselbe Rückfrage auf dem Startbildschirm und in den Einstellungen */
export function BeispielRueckfrage({ wirkstoff, laden, schliessen }: { wirkstoff: WirkstoffId; laden: (w: WirkstoffId) => void; schliessen: () => void }) {
  return (
    <Rueckfrage frage={`Beispiel ${wirkstoffVon(wirkstoff).name} laden?`} ja="Laden" bestaetigt={() => laden(wirkstoff)} schliessen={schliessen}>
      <p>Die App zeigt dann erfundene Daten statt deiner eigenen. Deine Daten kommen zurück, wenn du die Beispieldaten entfernst.</p>
    </Rueckfrage>
  )
}
