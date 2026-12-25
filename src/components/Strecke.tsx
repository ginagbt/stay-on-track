import { formatMg, wirkstoffVon } from '../logic/regelwerk'
import type { Dosis, Eintrag, WirkstoffId } from '../logic/typen'
import { StufenSymbol } from './Bausteine'

/** Alle Dosisstufen als Stationen. Mit Einträgen steht unter jeder Station, wie es dort lief. */
export function Strecke({ wirkstoff, aktuell, eintraege }: { wirkstoff: WirkstoffId; aktuell: number; eintraege?: { mg: number; eintrag: Eintrag }[] }) {
  return (
    <ol className="strecke">
      {wirkstoffVon(wirkstoff).dosisstufenMg.map((mg) => {
        const lage = mg < aktuell ? 'erreicht' : mg === aktuell ? 'aktuell' : 'kommend'
        const hier = eintraege?.filter((e) => e.mg === mg) ?? []
        return (
          <li key={mg} className={lage} aria-current={lage === 'aktuell' ? 'step' : undefined}>
            <span className="station" aria-hidden="true" />
            <span aria-hidden="true">{formatMg(mg).replace(' mg', '')}</span>
            <span className="nur-vorlesen">
              {formatMg(mg)}
              {lage === 'aktuell' && ', aktuelle Stufe'}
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
