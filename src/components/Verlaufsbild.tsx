import { formatDatum, tageZwischen } from '../logic/datum'
import { beschwerdeName, formatMg, regelwerk } from '../logic/regelwerk'
import type { AppDaten, BeschwerdeId } from '../logic/typen'

const B = 340
const LINKS = 88
const RECHTS = B - 12
const OBEN = 30
const ABSTAND = 30
const UNTEN = OBEN + 4 * ABSTAND

/** Ein kleines Bild je Beschwerde: Schwere über die Therapiewochen, senkrechte Linien = Dosisänderungen */
export function Verlaufsbild({ daten, beschwerde }: { daten: AppDaten; beschwerde: BeschwerdeId }) {
  const { dosen, eintraege } = daten
  const start = dosen[0].datum
  const ende = Math.max(...eintraege.map((e) => tageZwischen(start, e.datum)), tageZwischen(start, dosen.at(-1)!.datum))
  const wochen = Math.max(4, Math.ceil((ende + 1) / 7))
  const x = (tage: number) => LINKS + (tage / (wochen * 7)) * (RECHTS - LINKS)
  const y = (schwere: number) => UNTEN - schwere * ABSTAND

  // Nicht angegebene Beschwerden gelten als "keine". Einträge vor dem berichtigten Startdatum entfallen.
  const punkte = eintraege
    .map((e) => ({ e, tage: tageZwischen(start, e.datum), schwere: e.beschwerden[beschwerde]?.schwere ?? 0 }))
    .filter((p) => p.tage >= 0)
  const schrittweite = Math.ceil(wochen / 5)
  const wochenTicks = Array.from({ length: wochen }, (_, i) => i + 1).filter((w) => (w - 1) % schrittweite === 0)
  const name = beschwerdeName(beschwerde)

  // Dosis nur beschriften, wenn neben der vorigen Beschriftung Platz ist
  let letzteBeschriftung = -Infinity
  const linien = dosen.map((d) => {
    const pos = x(tageZwischen(start, d.datum))
    const text = formatMg(d.mg)
    const zeigen = pos - letzteBeschriftung > 52
    if (zeigen) letzteBeschriftung = pos
    return { pos, text, zeigen, datum: d.datum }
  })

  return (
    <figure className="verlaufsbild">
      <figcaption>{name}</figcaption>
      <svg viewBox={`0 0 ${B} ${UNTEN + 46}`} role="img" aria-label={`Schwere von ${name} über die Therapiewochen. Alle Werte stehen in der Liste der Einträge.`}>
        {regelwerk.skalen.schwere.map((wort, i) => (
          <g key={wort}>
            <line className="raster" x1={LINKS} x2={RECHTS} y1={y(i)} y2={y(i)} />
            <text x={LINKS - 8} y={y(i) + 4} textAnchor="end">
              {wort}
            </text>
          </g>
        ))}
        {wochenTicks.map((w) => (
          <text key={w} x={x((w - 1) * 7)} y={UNTEN + 22} textAnchor="middle">
            {w}
          </text>
        ))}
        <text x={(LINKS + RECHTS) / 2} y={UNTEN + 41} textAnchor="middle">
          Therapiewoche
        </text>
        {linien.map((l) => (
          <g key={`${l.datum}-${l.text}`}>
            <line className="dosislinie" x1={l.pos} x2={l.pos} y1={OBEN - 9} y2={UNTEN} />
            {l.zeigen && (
              <text className="dosistext" x={Math.min(l.pos, RECHTS - 14)} y={OBEN - 14} textAnchor="middle">
                {l.text}
              </text>
            )}
          </g>
        ))}
        <polyline className="datenlinie" points={punkte.map((p) => `${x(p.tage)},${y(p.schwere)}`).join(' ')} />
        {punkte.map((p) => (
          <g key={p.e.id}>
            <circle className="datenpunkt" cx={x(p.tage)} cy={y(p.schwere)} r={4.5} />
            <circle fill="transparent" cx={x(p.tage)} cy={y(p.schwere)} r={12}>
              <title>{`${formatDatum(p.e.datum)}: ${regelwerk.skalen.schwere[p.schwere]}`}</title>
            </circle>
          </g>
        ))}
      </svg>
    </figure>
  )
}
