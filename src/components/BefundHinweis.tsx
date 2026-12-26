import { Info } from 'lucide-react'
import type { Befund } from '../logic/pruefung'

/** Sagt offen, was beim Laden beschädigt war */
export function BefundHinweis({ befund, gelesen }: { befund: Befund; gelesen: () => void }) {
  const { entfernt, korrigiert, angaben } = befund
  return (
    <div className="hinweis nicht-drucken" role="alert">
      <Info aria-hidden="true" />
      <div>
        {entfernt > 0 && (
          <p>
            {entfernt === 1 ? 'Ein Eintrag war beschädigt und wird nicht mehr angezeigt.' : `${entfernt} Einträge waren beschädigt und werden nicht mehr angezeigt.`} Fehlt dein
            letzter Eintrag, trag ihn bitte neu ein.
          </p>
        )}
        {korrigiert > 0 && (
          <p>
            {korrigiert === 1 ? 'Bei einem Eintrag' : `Bei ${korrigiert} Einträgen`} passte die gespeicherte Stufe nicht zu deinen Antworten. Die App hat sie neu bestimmt.
          </p>
        )}
        {angaben && <p>Einzelne Angaben waren beschädigt. Bitte prüfe Dosis und Praxis in den Einstellungen.</p>}
        <button type="button" className="textknopf" onClick={gelesen}>
          Verstanden
        </button>
      </div>
    </div>
  )
}
