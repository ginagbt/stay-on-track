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
  /** Entweder eine Quelle für alle oder je Wirkstoff die passende Fachinformation */
  quelle?: string
  quelleJeWirkstoff?: Record<WirkstoffId, string>
}

export type Kontakt = 'praxis' | 'terminportal' | 'videosprechstunde' | 'bericht' | '116117' | '112'

export interface StufenText {
  name: string
  text: string
  /** Steht zusätzlich unter dem Text, wenn Beschwerden eingetragen sind */
  zusatzMitBeschwerden?: TextMitQuelle
  textOhneBeschwerden?: string
  hinweiseZeigen: boolean
  zusatz: TextMitQuelle | null
  kontakte: Kontakt[]
}

/** Ein Text mit seiner eigenen Quelle */
export interface TextMitQuelle {
  text: string
  quelle: string
}

export interface Hinweisgruppe {
  texte: TextMitQuelle[]
  /** Erscheint, wenn es für diese Beschwerde keine eigenen Tipps gibt */
  stattTipps?: TextMitQuelle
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
  /** Sind alle genannten Beschwerden eingetragen, entfallen diese Tipps, weil sie sich sonst widersprechen */
  widersprueche: { beschwerden: BeschwerdeId[]; ausblenden: string[] }[]
  anbieter: Record<'terminportal' | 'videosprechstunde', Anbieter>
  texte: Record<
    'dosisSatz' | 'kennzeichnung' | 'keineBeratung' | 'prototyp' | 'tippsEinleitung' | 'allesGut' | 'extern' | 'beispielanbieter' | 'anbieterWahl',
    string
  > & { dosiserhoehung: TextMitQuelle; quelleBasch: TextMitQuelle; sonstiges: { titel: string; hinweis: string; maxZeichen: number } }
}

export const regelwerk = json as unknown as Regelwerk

/** Wandelt ein Wort der Skala in seine Position um. Ein Tippfehler im Regelwerk fällt so sofort auf. */
export function skalenwert(skala: keyof Regelwerk['skalen'], wort: string): number {
  const wert = regelwerk.skalen[skala].indexOf(wort)
  if (wert < 0) throw new Error(`"${wort}" fehlt in der Skala "${skala}" im Regelwerk`)
  return wert
}

/** Quelle einer Regel, passend zum Wirkstoff */
export function regelQuelle(id: string, wirkstoff: WirkstoffId): string {
  const regel = regelwerk.regeln.find((r) => r.id === id)
  const quelle = regel?.quelleJeWirkstoff?.[wirkstoff] ?? regel?.quelle
  if (!quelle) throw new Error(`Für die Regel "${id}" fehlt im Regelwerk eine Quelle`)
  return quelle
}

/** Quellenzeile unter „Warum diese Einordnung?“. Eine eigene Festlegung ist keine Quelle und heißt auch nicht so. */
export function quellenzeile(id: string, wirkstoff: WirkstoffId): string {
  const quelle = regelQuelle(id, wirkstoff)
  return quelle.startsWith('Eigene Festlegung') ? quelle : `Quelle: ${quelle}`
}

export const beschwerdeName = (id: BeschwerdeId) => regelwerk.beschwerden.find((b) => b.id === id)!.name
export const wirkstoffVon = (id: WirkstoffId) => regelwerk.wirkstoffe.find((w) => w.id === id)!
export const formatMg = (mg: number) => `${String(mg).replace('.', ',')} mg`
