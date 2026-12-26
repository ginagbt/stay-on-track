import json from '../rules/regelwerk.json'
import type { BeschwerdeId, Stufe, WarnzeichenId, WirkstoffId } from './typen'

export type Bedingung =
  | { art: 'warnzeichen'; warnzeichen: WarnzeichenId }
  | { art: 'schwereAb'; schwere: string }
  | { art: 'schwereZunahme' }
  | { art: 'schwereAbNachTagen'; schwere: string; mehrAlsTage: number }
  | { art: 'beeintraechtigungAb'; beeintraechtigung: string }

export interface Regel {
  id: string
  stufe: Stufe
  bedingung: Bedingung
  begruendung: string
  quelle: string
}

export type Kontakt = 'praxis' | 'terminportal' | 'videosprechstunde' | 'bericht' | '116117' | '112'

export interface StufenText {
  name: string
  text: string
  textOhneBeschwerden?: string
  hinweiseZeigen: boolean
  zusatz: string | null
  kontakte: Kontakt[]
}

export interface Hinweisgruppe {
  quelle: string
  texte: string[]
}

/** Externer Anbieter für Termine. Wird nur verlinkt, nie von der App selbst aufgerufen. */
export interface Anbieter {
  name: string
  domain: string
  url: string
  textEigen: string
  textSuche: string
}

export interface Regelwerk {
  version: string
  skalen: { haeufigkeit: string[]; schwere: string[]; beeintraechtigung: string[] }
  wirkstoffe: { id: WirkstoffId; name: string; dosisstufenMg: number[] }[]
  beschwerden: { id: BeschwerdeId; name: string }[]
  warnzeichen: { id: WarnzeichenId; frage: string }[]
  regeln: Regel[]
  stufen: Record<'1' | '2' | '3', StufenText>
  hinweise: Record<'allgemein' | BeschwerdeId, Hinweisgruppe>
  anbieter: Record<'terminportal' | 'videosprechstunde', Anbieter>
  texte: Record<
    'dosisSatz' | 'kennzeichnung' | 'keineBeratung' | 'prototyp' | 'aufKurs' | 'allesGut' | 'extern' | 'beispielanbieter' | 'anbieterWahl',
    string
  > & { dosiserhoehung: { text: string; quelle: string } }
}

export const regelwerk = json as unknown as Regelwerk

/** Wandelt ein Wort der Skala in seine Position um. Ein Tippfehler im Regelwerk fällt so sofort auf. */
export function skalenwert(skala: keyof Regelwerk['skalen'], wort: string): number {
  const wert = regelwerk.skalen[skala].indexOf(wort)
  if (wert < 0) throw new Error(`"${wort}" fehlt in der Skala "${skala}" im Regelwerk`)
  return wert
}

export const beschwerdeName = (id: BeschwerdeId) => regelwerk.beschwerden.find((b) => b.id === id)!.name
export const wirkstoffVon = (id: WirkstoffId) => regelwerk.wirkstoffe.find((w) => w.id === id)!
export const formatMg = (mg: number) => `${String(mg).replace('.', ',')} mg`
