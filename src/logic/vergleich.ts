import { beschwerdeName, regelwerk } from './regelwerk'
import type { BeschwerdeId, Beschwerden } from './typen'

export type Richtung = 'leichter' | 'gleich' | 'staerker' | 'neu' | 'weg'

export interface Vergleichszeile {
  id: BeschwerdeId
  richtung: Richtung
  text: string
}

const WORTE: Record<Richtung, string> = {
  leichter: 'leichter als beim letzten Mal',
  gleich: 'gleich wie beim letzten Mal',
  staerker: 'stärker als beim letzten Mal',
  neu: 'neu seit deinem letzten Eintrag',
  weg: 'seit deinem letzten Eintrag nicht mehr eingetragen',
}

/** Vergleicht die Schwere je Beschwerde mit dem direkt vorherigen Eintrag. Ohne vorherigen Eintrag leer. */
export function vergleiche(jetzt: Beschwerden, vorher: Beschwerden | undefined): Vergleichszeile[] {
  if (!vorher) return []
  return regelwerk.beschwerden.flatMap(({ id }) => {
    const a = vorher[id]
    const b = jetzt[id]
    if (!a && !b) return []
    const richtung: Richtung = !a ? 'neu' : !b ? 'weg' : b.schwere < a.schwere ? 'leichter' : b.schwere > a.schwere ? 'staerker' : 'gleich'
    return { id, richtung, text: `${beschwerdeName(id)}: ${WORTE[richtung]}` }
  })
}
