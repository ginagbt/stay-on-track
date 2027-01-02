import { heute } from './datum'
import { istBeschwerden } from './pruefung'
import { regelwerk } from './regelwerk'
import type { BeschwerdeId, Bewertung, Datum, Warnzeichen } from './typen'

/** Angefangener Eintrag, damit nach einem Abbruch nichts verloren geht. Gilt nur am selben Tag. */
export interface Entwurf {
  datum: Datum
  /** Tag, für den der Eintrag gilt. Fehlt bei älteren Entwürfen, dann heute. */
  tag?: Datum
  nummer: number
  gewaehlt: BeschwerdeId[]
  werte: Partial<Record<BeschwerdeId, Partial<Bewertung>>>
  warn: Partial<Warnzeichen>
  notiz: string
}

const SCHLUESSEL = 'stay-on-track-entwurf'

export function merkeEntwurf(e: Omit<Entwurf, 'datum'>) {
  try {
    if (e.gewaehlt.length === 0) localStorage.removeItem(SCHLUESSEL)
    else localStorage.setItem(SCHLUESSEL, JSON.stringify({ ...e, datum: heute() }))
  } catch {
    // Speicher voll oder gesperrt: Der Eintrag geht trotzdem weiter, nur ohne Merken
  }
}

export const loescheEntwurf = () => localStorage.removeItem(SCHLUESSEL)

/** null = kein Entwurf von heute oder nicht lesbar */
export function ladeEntwurf(): Entwurf | null {
  try {
    const e = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null') as Entwurf | null
    if (!e || e.datum !== heute() || typeof e.notiz !== 'string' || !Number.isInteger(e.nummer) || e.nummer < 0) return null
    if (!e.gewaehlt.length || !e.gewaehlt.every((id) => regelwerk.beschwerden.some((b) => b.id === id))) return null
    // Halb beantwortete Beschwerden sind erlaubt, falsche Werte nicht
    const ergaenzt = Object.fromEntries(Object.entries(e.werte).map(([id, w]) => [id, { haeufigkeit: 0, schwere: 0, beeintraechtigung: 0, ...w }]))
    if (!istBeschwerden(ergaenzt) || !Object.values(e.warn).every((w) => typeof w === 'boolean')) return null
    return typeof e.tag === 'string' ? e : { ...e, tag: undefined }
  } catch {
    return null
  }
}
