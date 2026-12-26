import { formatMg } from '../logic/regelwerk'
import type { Dosis, Eintrag, WirkstoffId } from '../logic/typen'
import { StufenSymbol } from './Bausteine'

/** Nur die Stufen, die die Person mit diesem Wirkstoff schon hatte, in zeitlicher Reihenfolge. Die letzte ist die aktuelle. */
export const bisherigeStufen = (dosen: Dosis[], wirkstoff: WirkstoffId) => [...new Set(dosen.filter((d) => d.wirkstoff === wirkstoff).map((d) => d.mg))]

/**
 * Die bisherigen Dosisstufen. Bewusst ohne kommende Stufen und ohne Fortschritt: Eine höhere Dosis ist kein Ziel.
 * Mit Einträgen steht unter jeder Stufe, wie es dort lief.
 */
export function Strecke({ dosen, wirkstoff, eintraege }: { dosen: Dosis[]; wirkstoff: WirkstoffId; eintraege?: { mg: number; eintrag: Eintrag }[] }) {
  const aktuell = dosen.filter((d) => d.wirkstoff === wirkstoff).at(-1)?.mg
  return (
    <ol className="strecke">
      {bisherigeStufen(dosen, wirkstoff).map((mg) => {
        const hier = eintraege?.filter((e) => e.mg === mg) ?? []
        return (
          <li key={mg} className={mg === aktuell ? 'aktuell' : undefined} aria-current={mg === aktuell || undefined}>
            <span className="station" aria-hidden="true" />
            <span aria-hidden="true">{formatMg(mg).replace(' mg', '')}</span>
            <span className="nur-vorlesen">
              {formatMg(mg)}
              {mg === aktuell ? ', aktuelle Stufe' : ', frühere Stufe'}
              {hier.length > 0 && `, Einträge: ${hier.length}`}
            </span>
            {hier.length > 0 && (
              <span className="strecke-punkte" aria-hidden="true">
                {hier.map((e) => (
                  <StufenSymbol key={e.eintrag.id} stufe={e.eintrag.stufe} />
                ))}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** Die Dosis, die am Tag des Eintrags galt. Richtet sich nach dem Datum, damit Berichtigungen mitgehen. */
export const dosisAm = (dosen: Dosis[], datum: string) => dosen.filter((d) => d.datum <= datum).at(-1) ?? dosen[0]
