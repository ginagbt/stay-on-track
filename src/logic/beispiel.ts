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
  | { mg: number }
  | { beschwerden: Beschwerden; warn?: Partial<Warnzeichen> }
)

const leicht = w('selten', 'leicht', 'ein wenig')
const maessig = w('gelegentlich', 'mäßig', 'ein wenig')
const schwer = w('häufig', 'schwer', 'ein wenig')

/**
 * Frei erfunden, nur zum Vorführen. Je Wirkstoff ein eigener Verlauf mit einer Stufe mehr alle 28 Tage.
 * Die Einträge mit "fall" entsprechen den Fallbeispielen aus den Tests.
 */
const EREIGNISSE: Record<WirkstoffId, Ereignis[]> = {
  tirzepatid: [
    { vorTagen: 84, mg: 2.5 },
    { vorTagen: 77, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 70, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 63, beschwerden: {} },
    { vorTagen: 56, mg: 5 },
    { vorTagen: 51, beschwerden: { uebelkeit: maessig }, fall: 'F1' },
    { vorTagen: 44, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 37, beschwerden: {} },
    { vorTagen: 30, beschwerden: {} },
    { vorTagen: 28, mg: 7.5 },
    { vorTagen: 23, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 18, beschwerden: { bauchschmerzen: schwer }, warn: { W2: true }, abgeklaert: true, fall: 'F4' },
    { vorTagen: 11, beschwerden: { bauchschmerzen: leicht } },
    { vorTagen: 4, beschwerden: {} },
  ],
  semaglutid: [
    { vorTagen: 101, mg: 0.25 },
    { vorTagen: 94, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 87, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 80, beschwerden: {} },
    { vorTagen: 73, mg: 0.5 },
    { vorTagen: 63, beschwerden: { erbrechen: schwer }, fall: 'F3a' },
    { vorTagen: 63, stunde: 20, beschwerden: { erbrechen: schwer }, warn: { W1: true }, abgeklaert: true, fall: 'F3b' },
    { vorTagen: 56, beschwerden: { erbrechen: leicht } },
    { vorTagen: 49, beschwerden: {} },
    { vorTagen: 45, mg: 1 },
    { vorTagen: 38, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 31, beschwerden: {} },
    { vorTagen: 24, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 17, beschwerden: {} },
    { vorTagen: 10, beschwerden: {} },
    { vorTagen: 3, beschwerden: { verstopfung: maessig }, fall: 'F2' },
  ],
}

/** Spielt die Ereignisse der Reihe nach durch. Die Stufen vergibt dabei das Regelwerk, sie sind nicht vorgegeben. */
export function beispieldaten(wirkstoff: WirkstoffId, jetzt = new Date()): { daten: AppDaten; faelle: Record<string, string> } {
  const am = (vorTagen: number, stunde: number) => new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() - vorTagen, stunde)
  const faelle: Record<string, string> = {}
  let daten: AppDaten = {
    schema: 1,
    beispiel: true,
    einstellungen: {
      vorname: 'Alex',
      praxisTelefon: '',
      terminportal: '',
      videosprechstunde: '',
      erinnerungTag: jetzt.getDay(),
      erinnerungZeit: '18:00',
    },
    dosen: [],
    eintraege: [],
  }
  for (const e of EREIGNISSE[wirkstoff]) {
    const zeit = am(e.vorTagen, e.stunde ?? 18)
    if ('mg' in e) {
      daten = { ...daten, dosen: [...daten.dosen, { wirkstoff, mg: e.mg, datum: heute(zeit) }] }
      continue
    }
    const eintrag = neuerEintrag(daten, e.beschwerden, { W1: false, W2: false, ...e.warn }, zeit)
    daten = { ...daten, eintraege: [...daten.eintraege, eintrag] }
    if (e.abgeklaert) daten = bestaetigeAbklaerung(daten, eintrag.id, am(e.vorTagen - 1, 12))
    if (e.fall) faelle[e.fall] = eintrag.id
  }
  return { daten, faelle }
}
