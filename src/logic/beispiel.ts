import { heute } from './datum'
import { bestaetigeAbklaerung, neuerEintrag } from './eintrag'
import { skalenwert } from './regelwerk'
import type { AppDaten, Beschwerden, Bewertung, Warnzeichen, WirkstoffId } from './typen'

const w = (haeufigkeit: string, schwere: string, beeintraechtigung: string): Bewertung => ({
  haeufigkeit: skalenwert('haeufigkeit', haeufigkeit),
  schwere: skalenwert('schwere', schwere),
  beeintraechtigung: skalenwert('beeintraechtigung', beeintraechtigung),
})

type Ereignis = { vorTagen: number; stunde?: number; abgeklaert?: boolean; fall?: string } & (
  | { dosis: [WirkstoffId, number] }
  | { beschwerden: Beschwerden; warn?: Partial<Warnzeichen> }
)

const leicht = w('selten', 'leicht', 'ein wenig')
const maessig = w('gelegentlich', 'mäßig', 'ein wenig')
const schwer = w('häufig', 'schwer', 'ein wenig')

/** Frei erfunden, nur zum Vorführen. Die Einträge mit "fall" entsprechen den Fallbeispielen aus den Tests. */
const EREIGNISSE: Ereignis[] = [
  { vorTagen: 185, dosis: ['tirzepatid', 2.5] },
  { vorTagen: 178, beschwerden: { uebelkeit: leicht } },
  { vorTagen: 164, beschwerden: {} },
  { vorTagen: 157, dosis: ['tirzepatid', 5] },
  { vorTagen: 152, beschwerden: { uebelkeit: maessig }, fall: 'F1' },
  { vorTagen: 138, beschwerden: { uebelkeit: leicht } },
  { vorTagen: 129, dosis: ['tirzepatid', 7.5] },
  { vorTagen: 119, beschwerden: { bauchschmerzen: schwer }, warn: { W2: true }, abgeklaert: true, fall: 'F4' },
  { vorTagen: 108, beschwerden: { durchfall: leicht } },
  { vorTagen: 101, dosis: ['semaglutid', 0.25] },
  { vorTagen: 94, beschwerden: { uebelkeit: leicht } },
  { vorTagen: 80, beschwerden: {} },
  { vorTagen: 73, dosis: ['semaglutid', 0.5] },
  { vorTagen: 63, beschwerden: { erbrechen: schwer }, fall: 'F3a' },
  { vorTagen: 63, stunde: 20, beschwerden: { erbrechen: schwer }, warn: { W1: true }, abgeklaert: true, fall: 'F3b' },
  { vorTagen: 52, beschwerden: { erbrechen: leicht } },
  { vorTagen: 45, dosis: ['semaglutid', 1] },
  { vorTagen: 38, beschwerden: {} },
  { vorTagen: 24, beschwerden: { uebelkeit: leicht } },
  { vorTagen: 10, beschwerden: {} },
  { vorTagen: 3, beschwerden: { verstopfung: maessig }, fall: 'F2' },
]

/** Spielt die Ereignisse der Reihe nach durch. Die Stufen vergibt dabei das Regelwerk, sie sind nicht vorgegeben. */
export function beispieldaten(jetzt = new Date()): { daten: AppDaten; faelle: Record<string, string> } {
  const am = (vorTagen: number, stunde: number) => new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() - vorTagen, stunde)
  const faelle: Record<string, string> = {}
  let daten: AppDaten = {
    schema: 1,
    beispiel: true,
    einstellungen: {
      vorname: 'Alex',
      // Rufnummer aus dem Bereich, der für Filme und Beispiele frei gehalten wird
      praxisTelefon: '069 90009 000',
      terminportal: '',
      videosprechstunde: '',
      erinnerungTag: jetzt.getDay(),
      erinnerungZeit: '18:00',
    },
    dosen: [],
    eintraege: [],
  }
  for (const e of EREIGNISSE) {
    const zeit = am(e.vorTagen, e.stunde ?? 18)
    if ('dosis' in e) {
      daten = { ...daten, dosen: [...daten.dosen, { wirkstoff: e.dosis[0], mg: e.dosis[1], datum: heute(zeit) }] }
      continue
    }
    const eintrag = neuerEintrag(daten, e.beschwerden, { W1: false, W2: false, ...e.warn }, zeit)
    daten = { ...daten, eintraege: [...daten.eintraege, eintrag] }
    if (e.abgeklaert) daten = bestaetigeAbklaerung(daten, eintrag.id, am(e.vorTagen - 1, 12))
    if (e.fall) faelle[e.fall] = eintrag.id
  }
  return { daten, faelle }
}
