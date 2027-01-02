import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Bericht } from '../screens/Bericht'
import { DosisAendern } from '../screens/DosisAendern'
import { Ergebnis } from '../screens/Ergebnis'
import { Start } from '../screens/Start'
import { Verlauf } from '../screens/Verlauf'
import { berichtInhalt } from './bericht'
import { heute, plusTage } from './datum'
import { bestaetigeAbklaerung, fruehesterTag, mitDosen, mitEintrag, neuerEintrag, offeneWarnung, tagErlaubt } from './eintrag'
import { berichtPdf } from './pdf'
import { pruefeDaten } from './pruefung'
import type { AppDaten, Eintrag } from './typen'

const NEIN = { W1: false, W2: false }
const b = (schwere: number) => ({ uebelkeit: { haeufigkeit: 1, schwere, beeintraechtigung: 1 } })
const leer: AppDaten = {
  schema: 1,
  einstellungen: { vorname: '', praxisName: '', praxisTelefon: '', begleiter: true, terminportal: '', videosprechstunde: '', erinnerungTag: 0, erinnerungZeit: '18:00' },
  dosen: [{ wirkstoff: 'tirzepatid', mg: 5, datum: '2026-11-01' }],
  eintraege: [],
}
const am = (tag: number, stunde = 12) => new Date(2026, 11, tag, stunde)
/** Zwei Einträge, zeitnah gemacht: am 10.12. leicht, am 24.12. mäßig (Stufe 2, B2) */
const erster = neuerEintrag(leer, b(1), NEIN, am(10))
const zweiter = neuerEintrag(mitEintrag(leer, erster), b(2), NEIN, am(24))
const daten = mitEintrag(mitEintrag(leer, erster), zweiter)
const ids = (d: AppDaten) => d.eintraege.map((e) => e.datum)

describe('Nachtragen: erlaubte Tage', () => {
  it('reicht genau 14 Tage zurück und nie in die Zukunft', () => {
    const erlaubt = (tag: string) => tagErlaubt(leer.dosen, tag, '2026-12-30')
    expect(['2026-12-30', '2026-12-29', '2026-12-16'].map(erlaubt)).toEqual([true, true, true])
    expect(['2026-12-31', '2026-12-15', ''].map(erlaubt)).toEqual([false, false, false])
  })
  it('geht nicht vor die erste eingetragene Dosis, weil die Tage dann unbekannt sind', () => {
    expect(fruehesterTag([{ wirkstoff: 'tirzepatid', mg: 5, datum: '2026-12-25' }], '2026-12-30')).toBe('2026-12-25')
    expect(fruehesterTag(leer.dosen, '2026-12-30')).toBe('2026-12-16')
  })
})

describe('Nachtragen: Einordnung', () => {
  it('zählt die Tage seit der Erhöhung bis zum gewählten Tag, mit der Dosis von damals', () => {
    const dosen = [...leer.dosen, { wirkstoff: 'tirzepatid' as const, mg: 7.5, datum: '2026-12-22' }]
    const e = neuerEintrag({ ...leer, dosen }, b(1), NEIN, am(30), '2026-12-20')
    expect([e.datum, e.tageSeitErhoehung, e.dosis.mg, e.nachgetragenAm]).toEqual(['2026-12-20', 49, 5, '2026-12-30'])
  })
  it('vergleicht für B2 mit dem zeitlich vorherigen Eintrag, nicht mit dem zuletzt eingegebenen', () => {
    // Ohne B3: Erhöhung am 01.12.
    const d = { ...daten, dosen: [{ ...leer.dosen[0], datum: '2026-12-01' }] }
    const mehr = neuerEintrag(d, b(2), NEIN, am(28), '2026-12-17')
    expect([mehr.stufe, mehr.regel]).toEqual([2, 'B2'])
    const gleich = neuerEintrag(d, b(1), NEIN, am(28), '2026-12-17')
    expect([gleich.stufe, gleich.regel]).toEqual([1, null])
    // Vor dem ersten Eintrag gibt es nichts zu vergleichen
    expect(neuerEintrag(d, b(2), NEIN, am(20), '2026-12-08').regel).toBeNull()
  })
  it('steht an der zeitlich richtigen Stelle, spätere Einträge bleiben unverändert', () => {
    const neu = neuerEintrag(daten, b(2), NEIN, am(28), '2026-12-17')
    const danach = mitEintrag(daten, neu)
    expect(ids(danach)).toEqual(['2026-12-10', '2026-12-17', '2026-12-24'])
    expect(danach.eintraege[0]).toBe(erster)
    expect(danach.eintraege[2]).toBe(zweiter)
    expect(pruefeDaten(danach)!.daten).toEqual(danach)
  })
  it('kommt am selben Tag nach den schon vorhandenen', () => {
    const neu = neuerEintrag(daten, b(1), NEIN, am(28), '2026-12-10')
    expect(mitEintrag(daten, neu).eintraege[1]).toBe(neu)
  })
  it('von heute gilt nicht als nachgetragen', () => {
    expect(neuerEintrag(daten, {}, NEIN, am(28))).not.toHaveProperty('nachgetragenAm')
  })
})

describe('Nachtragen: Warnzeichen', () => {
  const warn = neuerEintrag(daten, b(1), { W1: true, W2: false }, am(28), '2026-12-17')
  const danach = mitEintrag(daten, warn)
  const start = (d: AppDaten) => renderToStaticMarkup(<Start daten={d} sichern={() => true} beispielLaden={() => {}} />)

  it('ergibt Stufe 3 mit allen Kontaktwegen', () => {
    expect([warn.stufe, warn.regel]).toEqual([3, 'W1'])
    const html = renderToStaticMarkup(<Ergebnis eintrag={warn} einstellungen={leer.einstellungen} />)
    for (const weg of ['tel:112', 'tel:116117', 'Praxisnummer hinterlegen']) expect(html).toContain(weg)
  })
  it('zeigt die Warnkarte auf Start, auch wenn es einen Eintrag zu einem späteren Tag gibt', () => {
    expect(offeneWarnung(danach)).toBe(warn)
    expect(start(danach)).toContain('112 anrufen')
    expect(start(danach)).not.toContain('Tipp für dich')
  })
  it('nimmt die Warnkarte nach Bestätigung oder neuem Eintrag weg', () => {
    expect(offeneWarnung(bestaetigeAbklaerung(danach, warn.id))).toBeUndefined()
    expect(offeneWarnung(mitEintrag(danach, neuerEintrag(danach, {}, NEIN, am(29))))).toBeUndefined()
  })
  it('ein harmloser Nachtrag zu einem früheren Tag verdeckt eine offene Warnung nicht', () => {
    const offen = mitEintrag(daten, neuerEintrag(daten, {}, { W1: false, W2: true }, am(28)))
    expect(offeneWarnung(mitEintrag(offen, neuerEintrag(offen, {}, NEIN, am(29), '2026-12-20')))?.regel).toBe('W2')
  })
})

describe('Dosisänderung rückwirkend', () => {
  const neueDosis = { wirkstoff: 'tirzepatid' as const, mg: 7.5, datum: '2026-12-20' }
  it('rechnet die Tage späterer Einträge neu, ohne die Stufe herabzusetzen', () => {
    expect([zweiter.tageSeitErhoehung, zweiter.stufe]).toEqual([53, 2])
    const danach = mitDosen(daten, [...daten.dosen, neueDosis], (e) => e.datum > neueDosis.datum)
    expect(danach.eintraege[0]).toBe(erster)
    expect(danach.eintraege[1]).toEqual({ ...zweiter, dosis: neueDosis, tageSeitErhoehung: 4 })
    // Auch beim nächsten Laden bleibt die Stufe
    expect(pruefeDaten(danach)).toEqual({ daten: danach, befund: { entfernt: 0, korrigiert: 0, angaben: false } })
  })
  it('zählt nach einer rückwirkenden Senkung weiter ab der letzten Erhöhung', () => {
    const danach = mitDosen(daten, [...daten.dosen, { ...neueDosis, mg: 2.5 }], (e) => e.datum > neueDosis.datum)
    expect([danach.eintraege[1].dosis.mg, danach.eintraege[1].tageSeitErhoehung]).toEqual([2.5, 53])
  })
  it('Datumsfeld beginnt bei der vorherigen Dosisstufe und endet heute', () => {
    const html = renderToStaticMarkup(<DosisAendern daten={leer} sichern={() => true} />)
    expect(html).toMatch(new RegExp(`type="date" min="2026-11-01" max="${heute()}"`))
  })
})

describe('„nachgetragen am“', () => {
  const neu = neuerEintrag(daten, b(1), NEIN, am(28), '2026-12-17')
  const danach = mitEintrag(daten, neu)
  it('steht in Verlauf, Bericht und PDF nur beim nachgetragenen Eintrag', () => {
    for (const html of [renderToStaticMarkup(<Verlauf daten={danach} sichern={() => true} />), renderToStaticMarkup(<Bericht daten={danach} />)])
      expect(html.match(/nachgetragen am 28\.12\.2026/g)).toHaveLength(1)
    expect(berichtInhalt(danach).eintraege.map((e) => e.nachgetragen)).toEqual([null, 'nachgetragen am 28.12.2026', null])
    expect(berichtPdf(berichtInhalt(danach)).output()).toContain('nachgetragen am')
  })
})

describe('Ältere und beschädigte Daten', () => {
  const laden = (e: unknown) => pruefeDaten({ ...leer, eintraege: [e] })!
  it('ohne die neuen Felder laden unverändert', () => {
    expect(laden(erster)).toEqual({ daten: { ...leer, eintraege: [erster] }, befund: { entfernt: 0, korrigiert: 0, angaben: false } })
  })
  it('unlesbare Zusatzangaben entfallen, der Eintrag bleibt', () => {
    for (const falsch of [{ nachgetragenAm: 5 }, { nachgetragenAm: '2026-99-01' }, { nachgetragenAm: '2026-12-01' }, { fall: '<b>' }, { fall: 3 }])
      expect(laden({ ...erster, ...falsch }).daten.eintraege).toEqual([erster])
  })
  it('falsch sortierte Einträge kommen in die zeitliche Reihenfolge', () => {
    const gedreht: Eintrag[] = [zweiter, erster]
    expect(ids(pruefeDaten({ ...leer, eintraege: gedreht })!.daten)).toEqual(['2026-12-10', '2026-12-24'])
  })
})

it('„Mir geht’s gut diese Woche“ gilt für heute', () => {
  const e = neuerEintrag({ ...leer, dosen: [{ ...leer.dosen[0], datum: plusTage(heute(), -5) }] }, {}, NEIN)
  expect([e.datum, e.tageSeitErhoehung, e.nachgetragenAm]).toEqual([heute(), 5, undefined])
})
