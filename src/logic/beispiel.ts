import { heute } from './datum'
import { bestaetigeAbklaerung, mitEintrag, neuerEintrag } from './eintrag'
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
const schwer = w('häufig', 'schwer', 'mäßig')

/**
 * Frei erfunden, nur zum Vorführen. Je Wirkstoff ein eigener Verlauf.
 * Die Dosis steigt bewusst nicht in festem Takt: Erst wenn die Beschwerden abgeklungen sind, folgt die nächste Stufe.
 * Nach stärkeren Beschwerden dauert das länger. Die App selbst leitet daraus keine Dosis ab.
 * Die Einträge mit "fall" entsprechen den Fallbeispielen aus den Tests.
 */
const EREIGNISSE: Record<WirkstoffId, Ereignis[]> = {
  tirzepatid: [
    { vorTagen: 119, mg: 2.5 },
    { vorTagen: 112, beschwerden: { uebelkeit: maessig } },
    { vorTagen: 105, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 98, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 91, beschwerden: {} },
    { vorTagen: 84, beschwerden: {} },
    { vorTagen: 82, mg: 5 },
    { vorTagen: 77, beschwerden: { uebelkeit: maessig }, fall: 'F1' },
    { vorTagen: 70, beschwerden: { uebelkeit: maessig } },
    { vorTagen: 63, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 56, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 49, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 42, beschwerden: {} },
    { vorTagen: 35, beschwerden: {} },
    { vorTagen: 33, mg: 7.5 },
    { vorTagen: 26, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 23, beschwerden: { bauchschmerzen: schwer }, warn: { W2: true }, abgeklaert: true, fall: 'F4' },
    { vorTagen: 16, beschwerden: { bauchschmerzen: leicht } },
    { vorTagen: 9, beschwerden: {} },
    { vorTagen: 3, beschwerden: {} },
  ],
  semaglutid: [
    { vorTagen: 140, mg: 0.25 },
    { vorTagen: 133, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 126, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 119, beschwerden: {} },
    { vorTagen: 112, beschwerden: {} },
    { vorTagen: 110, mg: 0.5 },
    { vorTagen: 100, beschwerden: { erbrechen: schwer }, fall: 'F3a' },
    { vorTagen: 100, beschwerden: { erbrechen: schwer }, stunde: 20, warn: { W1: true }, abgeklaert: true, fall: 'F3b' },
    { vorTagen: 93, beschwerden: { erbrechen: leicht } },
    { vorTagen: 86, beschwerden: { erbrechen: leicht } },
    { vorTagen: 79, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 72, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 65, beschwerden: {} },
    { vorTagen: 58, beschwerden: {} },
    { vorTagen: 51, beschwerden: {} },
    { vorTagen: 45, mg: 1 },
    { vorTagen: 38, beschwerden: { uebelkeit: leicht } },
    { vorTagen: 31, beschwerden: {} },
    { vorTagen: 24, beschwerden: { uebelkeit: leicht, sodbrennen: leicht } },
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
      praxisName: '',
      praxisTelefon: '',
      terminportal: '',
      videosprechstunde: '',
      erinnerungTag: jetzt.getDay(),
      erinnerungZeit: '18:00',
      begleiter: true,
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
    const eintrag = { ...neuerEintrag(daten, e.beschwerden, { W1: false, W2: false, ...e.warn }, zeit), ...(e.fall && { fall: e.fall }) }
    daten = mitEintrag(daten, eintrag)
    if (e.abgeklaert) daten = bestaetigeAbklaerung(daten, eintrag.id, am(e.vorTagen - 1, 12))
    if (e.fall) faelle[e.fall] = eintrag.id
  }
  return { daten, faelle }
}
