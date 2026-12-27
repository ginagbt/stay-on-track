import { heute, tageZwischen } from './datum'
import { einordnen } from './einordnung'
import { regelwerk } from './regelwerk'
import type { AppDaten, Beschwerden, Dosis, Eintrag, Warnzeichen } from './typen'

/** Die letzte Erhöhung oder der Beginn mit diesem Wirkstoff. Eine Senkung zählt nicht: Die Tage laufen dann weiter. */
export const letzteErhoehung = (dosen: Dosis[]): Dosis =>
  dosen.filter((d, i) => {
    const davor = dosen[i - 1]
    return !davor || davor.wirkstoff !== d.wirkstoff || d.mg > davor.mg
  }).at(-1)!

/** Baut aus den Antworten einen fertigen Eintrag mit Stufe */
export function neuerEintrag(daten: AppDaten, beschwerden: Beschwerden, warnzeichen: Warnzeichen, jetzt = new Date()): Eintrag {
  const datum = heute(jetzt)
  const dosis = daten.dosen.at(-1)!
  const tageSeitErhoehung = tageZwischen(letzteErhoehung(daten.dosen).datum, datum)
  const vorherige = daten.eintraege.at(-1)?.beschwerden
  const { stufe, regel } = einordnen({ beschwerden, warnzeichen, tageSeitErhoehung, vorherige })
  return { id: String(jetzt.getTime()), datum, beschwerden, warnzeichen, dosis, tageSeitErhoehung, stufe, regel: regel?.id ?? null }
}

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
