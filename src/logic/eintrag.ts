import { heute, tageZwischen } from './datum'
import { einordnen } from './einordnung'
import type { AppDaten, Beschwerden, Eintrag, Warnzeichen } from './typen'

/** Baut aus den Antworten einen fertigen Eintrag mit Stufe */
export function neuerEintrag(daten: AppDaten, beschwerden: Beschwerden, warnzeichen: Warnzeichen, jetzt = new Date()): Eintrag {
  const datum = heute(jetzt)
  const dosis = daten.dosen.at(-1)!
  const tageSeitErhoehung = tageZwischen(dosis.datum, datum)
  const vorherige = daten.eintraege.at(-1)?.beschwerden
  const { stufe, regel } = einordnen({ beschwerden, warnzeichen, tageSeitErhoehung, vorherige })
  return { id: String(jetzt.getTime()), datum, beschwerden, warnzeichen, dosis, tageSeitErhoehung, stufe, regel: regel?.id ?? null }
}
