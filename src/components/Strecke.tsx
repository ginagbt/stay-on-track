import { formatMg, regelwerk } from '../logic/regelwerk'
import type { Dosis, Eintrag, WirkstoffId } from '../logic/typen'
import { StufenSymbol } from './Bausteine'

/** Nur die Stufen, die die Person mit diesem Wirkstoff schon hatte, in zeitlicher Reihenfolge. Die letzte ist die aktuelle. */
export const bisherigeStufen = (dosen: Dosis[], wirkstoff: WirkstoffId) => [...new Set(dosen.filter((d) => d.wirkstoff === wirkstoff).map((d) => d.mg))]

/** Die bisherigen Dosisstufen. Bewusst ohne kommende Stufen und ohne Fortschritt: Eine höhere Dosis ist kein Ziel. */
export function Strecke({ dosen, wirkstoff }: { dosen: Dosis[]; wirkstoff: WirkstoffId }) {
  const aktuell = dosen.filter((d) => d.wirkstoff === wirkstoff).at(-1)?.mg
  return (
    <ol className="strecke">
      {bisherigeStufen(dosen, wirkstoff).map((mg) => (
        <li key={mg} className={mg === aktuell ? 'aktuell' : undefined} aria-current={mg === aktuell || undefined}>
          <span className="station" aria-hidden="true" />
          <span aria-hidden="true">{formatMg(mg).replace(' mg', '')}</span>
          <span className="nur-vorlesen">
            {formatMg(mg)}
            {mg === aktuell ? ', aktuelle Stufe' : ', frühere Stufe'}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Eine Zeile je bisheriger Dosisstufe, darin ein Farbkreis je Eintrag. Vorgelesen wird, wie oft welche Stufe vorkam. */
export function StufenListe({ dosen, wirkstoff, eintraege }: { dosen: Dosis[]; wirkstoff: WirkstoffId; eintraege: Eintrag[] }) {
  const aktuell = dosen.filter((d) => d.wirkstoff === wirkstoff).at(-1)?.mg
  return (
    <ol className="stufen-liste">
      {bisherigeStufen(dosen, wirkstoff).map((mg) => {
        const hier = eintraege.filter((e) => {
          const d = dosisAm(dosen, e.datum)
          return d.wirkstoff === wirkstoff && d.mg === mg
        })
        const anzahl = ([1, 2, 3] as const).map((s) => [hier.filter((e) => e.stufe === s).length, regelwerk.stufen[s].name] as const)
        return (
          <li key={mg}>
            <div>
              <strong>{formatMg(mg)}</strong>
              {mg === aktuell && <span className="neben">aktuell</span>}
            </div>
            <span className="farbkreise" aria-hidden="true">
              {hier.map((e) => (
                <StufenSymbol key={e.id} stufe={e.stufe} />
              ))}
              {hier.length === 0 && <span className="neben">Kein Eintrag</span>}
            </span>
            <span className="nur-vorlesen">
              {anzahl.filter(([n]) => n > 0).map(([n, name]) => `${n} mal ${name}`).join(', ') || 'Kein Eintrag'}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** Die Dosis, die am Tag des Eintrags galt. Richtet sich nach dem Datum, damit Berichtigungen mitgehen. */
export const dosisAm = (dosen: Dosis[], datum: string) => dosen.filter((d) => d.datum <= datum).at(-1) ?? dosen[0]
