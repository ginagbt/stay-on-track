import { plusTage } from './datum'
import { einordnen } from './einordnung'
import { pruefeLink, pruefeTelefon } from './kontakt'
import { regelwerk } from './regelwerk'
import type { AppDaten, Beschwerden, Bewertung, Datum, Dosis, Einstellungen, Eintrag, Stufe, Warnzeichen } from './typen'

/** Was beim Laden repariert wurde. Alles 0 oder false = die Daten waren in Ordnung. */
export interface Befund {
  /** Beschädigte Einträge, die nicht mehr angezeigt werden */
  entfernt: number
  /** Einträge, deren Stufe nicht zu den Antworten passte */
  korrigiert: number
  /** Dosis oder Einstellungen waren beschädigt */
  angaben: boolean
}

type Unbekannt = Record<string, unknown>
const istObjekt = (x: unknown): x is Unbekannt => typeof x === 'object' && x !== null && !Array.isArray(x)

function istDatum(x: unknown): x is Datum {
  if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false
  try {
    return plusTage(x, 0) === x
  } catch {
    return false
  }
}

const istDosis = (x: unknown): x is Dosis =>
  istObjekt(x) && regelwerk.wirkstoffe.some((w) => w.id === x.wirkstoff) && typeof x.mg === 'number' && x.mg > 0 && istDatum(x.datum)

const istBewertung = (x: unknown): x is Bewertung =>
  istObjekt(x) && (['haeufigkeit', 'schwere', 'beeintraechtigung'] as const).every((f) => Number.isInteger(x[f]) && regelwerk.skalen[f][x[f] as number] !== undefined)

export const istBeschwerden = (x: unknown): x is Beschwerden =>
  istObjekt(x) && Object.entries(x).every(([id, w]) => regelwerk.beschwerden.some((b) => b.id === id) && istBewertung(w))

const istWarnzeichen = (x: unknown): x is Warnzeichen => istObjekt(x) && regelwerk.warnzeichen.every((w) => typeof x[w.id] === 'boolean')

/**
 * Prüft einen Eintrag. null = Antworten unlesbar. Ist die Stufe unlesbar oder niedriger, als es die Antworten verlangen,
 * bestimmt das Regelwerk sie neu. So zeigt die App nie eine verharmlosende Einordnung.
 */
function pruefeEintrag(x: unknown, vorherige: Beschwerden | undefined): { eintrag: Eintrag; korrigiert: boolean } | null {
  if (!istObjekt(x) || typeof x.id !== 'string' || !x.id || !istDatum(x.datum)) return null
  if (!istBeschwerden(x.beschwerden) || !istWarnzeichen(x.warnzeichen) || !istDosis(x.dosis) || !Number.isInteger(x.tageSeitErhoehung)) return null
  const eintrag = { ...x } as unknown as Eintrag
  if (!istDatum(eintrag.abgeklaertAm)) delete eintrag.abgeklaertAm
  if (typeof eintrag.sonstiges !== 'string') delete eintrag.sonstiges
  // Zusatzangaben ohne Einfluss auf die Stufe: Unlesbares entfällt, der Eintrag bleibt
  if (!istDatum(eintrag.nachgetragenAm) || eintrag.nachgetragenAm <= eintrag.datum) delete eintrag.nachgetragenAm
  if (typeof eintrag.fall !== 'string' || !/^F\d[a-z]?$/.test(eintrag.fall)) delete eintrag.fall

  const lesbar = [1, 2, 3].includes(x.stufe as number)
  const gespeichert = regelwerk.regeln.find((r) => r.id === x.regel)
  // Der vorherige Eintrag kann gelöscht sein. Er zählt deshalb nur, wenn die Stufe ganz fehlt.
  const { beschwerden, warnzeichen, tageSeitErhoehung } = eintrag
  const neu = einordnen({ beschwerden, warnzeichen, tageSeitErhoehung, vorherige: lesbar ? undefined : vorherige })
  const richtig = gespeichert && gespeichert.stufe > neu.stufe ? { stufe: gespeichert.stufe, regel: gespeichert } : neu
  if (lesbar && (x.stufe as Stufe) >= richtig.stufe) return { eintrag: { ...eintrag, regel: gespeichert?.id ?? null }, korrigiert: false }
  return { eintrag: { ...eintrag, stufe: richtig.stufe, regel: richtig.regel?.id ?? null }, korrigiert: true }
}

function pruefeEinstellungen(x: Unbekannt): { einstellungen: Einstellungen; beschaedigt: boolean } {
  let beschaedigt = false
  /** Fehlende Angaben sind bei älteren Daten normal, falsche nicht */
  const wert = <T,>(feld: keyof Einstellungen, gut: (w: unknown) => boolean, sonst: T): T => {
    if (gut(x[feld])) return x[feld] as T
    if (x[feld] !== undefined) beschaedigt = true
    return sonst
  }
  const text = (w: unknown) => typeof w === 'string'
  const wahl = (w: unknown) => ['anbieter', 'eigen', 'aus'].includes(w as string)
  const einstellungen: Einstellungen = {
    vorname: wert('vorname', text, ''),
    praxisName: wert('praxisName', text, ''),
    praxisTelefon: wert('praxisTelefon', (w) => text(w) && pruefeTelefon(w as string) !== null, ''),
    terminportal: wert('terminportal', (w) => text(w) && pruefeLink(w as string) !== null, ''),
    videosprechstunde: wert('videosprechstunde', (w) => text(w) && pruefeLink(w as string) !== null, ''),
    erinnerungTag: wert('erinnerungTag', (w) => Number.isInteger(w) && (w as number) >= 0 && (w as number) <= 6, 0),
    erinnerungZeit: wert('erinnerungZeit', (w) => text(w) && /^([01]\d|2[0-3]):[0-5]\d$/.test(w as string), '18:00'),
    begleiter: wert('begleiter', (w) => typeof w === 'boolean', true),
  }
  for (const feld of ['terminportalWahl', 'videosprechstundeWahl'] as const) {
    const w = wert(feld, wahl, undefined)
    if (w) einstellungen[feld] = w
  }
  const darstellung = wert('darstellung', (w) => ['auto', 'hell', 'dunkel'].includes(w as string), undefined)
  if (darstellung) einstellungen.darstellung = darstellung
  return { einstellungen, beschaedigt }
}

/** Prüft gespeicherte Daten vollständig. null = nicht zu retten. */
export function pruefeDaten(x: unknown): { daten: AppDaten; befund: Befund } | null {
  if (!istObjekt(x) || x.schema !== 1) return null
  const befund: Befund = { entfernt: 0, korrigiert: 0, angaben: false }

  const eintraege: Eintrag[] = []
  const roheEintraege = Array.isArray(x.eintraege) ? x.eintraege : []
  if (!Array.isArray(x.eintraege)) befund.angaben = true
  for (const roh of roheEintraege) {
    const ergebnis = pruefeEintrag(roh, eintraege.at(-1)?.beschwerden)
    if (!ergebnis) befund.entfernt++
    else {
      eintraege.push(ergebnis.eintrag)
      if (ergebnis.korrigiert) befund.korrigiert++
    }
  }

  // Die App verlässt sich auf die zeitliche Reihenfolge. Am selben Tag bleibt die Reihenfolge der Eingabe.
  eintraege.sort((a, b) => a.datum.localeCompare(b.datum))

  const roheDosen = Array.isArray(x.dosen) ? x.dosen : []
  let dosen = roheDosen.filter(istDosis)
  if (dosen.length === 0 || dosen.length < roheDosen.length) befund.angaben = true
  // Jeder Eintrag kennt die Dosis von damals. Daraus lässt sich eine verlorene Angabe retten.
  if (dosen.length === 0 && eintraege.length > 0) dosen = [eintraege.at(-1)!.dosis]
  if (dosen.length === 0) return null

  const { einstellungen, beschaedigt } = pruefeEinstellungen(istObjekt(x.einstellungen) ? x.einstellungen : {})
  if (beschaedigt || !istObjekt(x.einstellungen)) befund.angaben = true
  return { daten: { schema: 1, ...(x.beispiel === true && { beispiel: true as const }), einstellungen, dosen, eintraege }, befund }
}
