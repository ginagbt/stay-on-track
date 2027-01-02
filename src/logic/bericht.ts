import { formatDatum, heute } from './datum'
import { formatMg, regelwerk, wirkstoffVon } from './regelwerk'
import type { AppDaten, Datum } from './typen'

/** Inhalt des Berichts in Worten. Anzeige, Ausdruck und PDF nutzen dieselben Angaben. */
export function berichtInhalt(daten: AppDaten, stichtag: Datum = heute()) {
  const { skalen } = regelwerk
  return {
    titel: 'Stay on Track – Bericht',
    erstellt: `Erstellt am ${formatDatum(stichtag)} (Forschungsprototyp)${daten.beispiel ? '. Beispieldaten, frei erfunden' : ''}`,
    anrede: daten.einstellungen.praxisName ? `Liebes Team der ${daten.einstellungen.praxisName},` : 'Liebes Praxisteam,',
    einleitung: 'anbei der Verlauf meiner Magen-Darm-Beschwerden seit der Dosiserhöhung, den ich in der App Stay on Track selbst erfasst habe.',
    dosen: daten.dosen.map((d) => `${wirkstoffVon(d.wirkstoff).name} ${formatMg(d.mg)}, seit ${formatDatum(d.datum)}`),
    eintraege: daten.eintraege.map((e) => ({
      id: e.id,
      datum: formatDatum(e.datum),
      tag: `Tag ${e.tageSeitErhoehung} nach Erhöhung`,
      nachgetragen: e.nachgetragenAm ? `nachgetragen am ${formatDatum(e.nachgetragenAm)}` : null,
      stufe: `Stufe ${e.stufe}: ${regelwerk.stufen[e.stufe].name}${e.regel ? ` (Regel ${e.regel})` : ''}`,
      abgeklaert: e.abgeklaertAm ? `ärztlich abgeklärt am ${formatDatum(e.abgeklaertAm)}` : null,
      zeilen: [
        ...regelwerk.beschwerden.flatMap((b) => {
          const w = e.beschwerden[b.id]
          if (!w) return []
          return `${b.name}: Häufigkeit ${skalen.haeufigkeit[w.haeufigkeit]}, Schwere ${skalen.schwere[w.schwere]}, Beeinträchtigung ${skalen.beeintraechtigung[w.beeintraechtigung]}`
        }),
        ...(Object.keys(e.beschwerden).length === 0 ? ['Keine Beschwerden'] : []),
        ...regelwerk.warnzeichen.filter((w) => e.warnzeichen[w.id]).map((w) => `Mit Ja beantwortet: ${w.frage}`),
        ...(e.sonstiges ? [`Sonstiges: ${e.sonstiges}`] : []),
      ],
    })),
    hinweis: 'Die Stufen beruhen auf eigenen Angaben. Sie sind keine Diagnose und keine Empfehlung zur Dosis.',
    gruss: ['Viele Grüße', ...(daten.einstellungen.vorname ? [daten.einstellungen.vorname] : [])],
  }
}

export type BerichtInhalt = ReturnType<typeof berichtInhalt>

export const berichtDateiname = (endung: 'pdf' | 'html', stichtag: Datum = heute()) => `Stay-on-Track-Bericht-${stichtag}.${endung}`
