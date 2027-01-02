import { heute, plusTage, tageZwischen } from './datum'
import { einordnen } from './einordnung'
import { regelwerk } from './regelwerk'
import type { AppDaten, Beschwerden, Datum, Dosis, Eintrag, Warnzeichen } from './typen'

/** Die letzte Erhöhung oder der Beginn mit diesem Wirkstoff. Eine Senkung zählt nicht: Die Tage laufen dann weiter. */
export const letzteErhoehung = (dosen: Dosis[]): Dosis =>
  dosen.filter((d, i) => {
    const vorige = dosen[i - 1]
    return !vorige || vorige.wirkstoff !== d.wirkstoff || d.mg > vorige.mg
  }).at(-1)!

/** Die Dosis, die an diesem Tag galt. Richtet sich nach dem Datum, damit Berichtigungen mitgehen. */
export const dosisAm = (dosen: Dosis[], datum: Datum): Dosis => dosen.filter((d) => d.datum <= datum).at(-1) ?? dosen[0]

const tageAm = (dosen: Dosis[], datum: Datum) => {
  const bisher = dosen.filter((d) => d.datum <= datum)
  return tageZwischen(letzteErhoehung(bisher.length > 0 ? bisher : dosen).datum, datum)
}

export const MAX_TAGE_ZURUECK = 14

/** Frühester Tag zum Nachtragen: 14 Tage zurück, aber nicht vor der ersten eingetragenen Dosis. Davor sind die Tage seit der Erhöhung unbekannt. */
export function fruehesterTag(dosen: Dosis[], stichtag: Datum): Datum {
  const grenze = plusTage(stichtag, -MAX_TAGE_ZURUECK)
  return dosen[0].datum > grenze && dosen[0].datum <= stichtag ? dosen[0].datum : grenze
}
export const tagErlaubt = (dosen: Dosis[], tag: Datum, stichtag: Datum) => tag >= fruehesterTag(dosen, stichtag) && tag <= stichtag

/** Der Eintrag, der zeitlich direkt vor diesem Tag liegt. Am selben Tag zählt der zuletzt eingegebene. */
const davor = (eintraege: Eintrag[], tag: Datum) => eintraege.filter((e) => e.datum <= tag).at(-1)

/** Baut aus den Antworten einen fertigen Eintrag mit Stufe. "tag" weicht nur beim Nachtragen von heute ab. */
export function neuerEintrag(daten: AppDaten, beschwerden: Beschwerden, warnzeichen: Warnzeichen, jetzt = new Date(), tag = heute(jetzt)): Eintrag {
  const dosis = dosisAm(daten.dosen, tag)
  const tageSeitErhoehung = tageAm(daten.dosen, tag)
  const vorherige = davor(daten.eintraege, tag)?.beschwerden
  const { stufe, regel } = einordnen({ beschwerden, warnzeichen, tageSeitErhoehung, vorherige })
  return {
    id: String(jetzt.getTime()),
    datum: tag,
    beschwerden,
    warnzeichen,
    dosis,
    tageSeitErhoehung,
    stufe,
    regel: regel?.id ?? null,
    ...(tag < heute(jetzt) && { nachgetragenAm: heute(jetzt) }),
  }
}

/** Fügt den Eintrag an der zeitlich richtigen Stelle ein. Alle anderen bleiben, wie sie sind. */
export const mitEintrag = (daten: AppDaten, neu: Eintrag): AppDaten => ({
  ...daten,
  eintraege: [...daten.eintraege.filter((e) => e.datum <= neu.datum), neu, ...daten.eintraege.filter((e) => e.datum > neu.datum)],
})

/**
 * Übernimmt geänderte Dosen und rechnet Dosis und Tage der betroffenen Einträge neu.
 * Keine Stufe wird dabei herabgesetzt. Höher wird sie nur, wenn das Regelwerk es verlangt, wie auch beim Laden.
 */
export function mitDosen(daten: AppDaten, dosen: Dosis[], betroffen: (e: Eintrag) => boolean): AppDaten {
  const eintraege = daten.eintraege.map((e) => {
    if (!betroffen(e) || e.datum < dosen[0].datum) return e
    const tageSeitErhoehung = tageAm(dosen, e.datum)
    const { stufe, regel } = einordnen({ beschwerden: e.beschwerden, warnzeichen: e.warnzeichen, tageSeitErhoehung })
    return { ...e, dosis: dosisAm(dosen, e.datum), tageSeitErhoehung, ...(stufe > e.stufe && { stufe, regel: regel!.id }) }
  })
  return { ...daten, dosen, eintraege }
}

/**
 * Der Eintrag, für den die Warnkarte gilt: eine nicht abgeklärte Stufe 3 ohne neueren Eintrag.
 * Ein nachgetragenes Warnzeichen bleibt auch dann stehen, wenn es schon Einträge zu späteren Tagen gab.
 */
export const offeneWarnung = ({ eintraege }: AppDaten): Eintrag | undefined =>
  eintraege.filter((e, i) => e.stufe === 3 && !e.abgeklaertAm && eintraege.slice(i + 1).every((x) => e.nachgetragenAm && Number(x.id) < Number(e.id))).at(-1)

/** Hängt die freie Notiz an den fertigen Eintrag. Die Stufe steht da schon fest. */
export function mitSonstiges(eintrag: Eintrag, notiz: string): Eintrag {
  const sonstiges = notiz.replace(/\s+/g, ' ').trim().slice(0, regelwerk.texte.sonstiges.maxZeichen)
  return sonstiges ? { ...eintrag, sonstiges } : eintrag
}

/** Merkt sich am Eintrag, dass die Beschwerden ärztlich abgeklärt sind. Stufe und Regel bleiben unverändert. */
export const bestaetigeAbklaerung = (daten: AppDaten, id: string, jetzt = new Date()): AppDaten => ({
  ...daten,
  eintraege: daten.eintraege.map((e) => (e.id === id && e.stufe === 3 ? { ...e, abgeklaertAm: heute(jetzt) } : e)),
})
