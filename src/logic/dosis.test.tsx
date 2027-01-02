import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { bisherigeStufen } from '../components/Strecke'
import { DosisAendern } from '../screens/DosisAendern'
import { Start } from '../screens/Start'
import { Verlauf } from '../screens/Verlauf'
import { berichtInhalt } from './bericht'
import { letzteErhoehung, neuerEintrag } from './eintrag'
import { berichtPdf } from './pdf'
import { pruefeDaten } from './pruefung'
import { formatMg, wirkstoffVon } from './regelwerk'
import type { AppDaten } from './typen'

const vorher: AppDaten = {
  schema: 1,
  einstellungen: { vorname: '', praxisName: '', praxisTelefon: '', begleiter: true, terminportal: '', videosprechstunde: '', erinnerungTag: 0, erinnerungZeit: '18:00' },
  dosen: [{ wirkstoff: 'semaglutid', mg: 2.4, datum: '2026-09-01' }],
  eintraege: [],
}
const nachher: AppDaten = { ...vorher, dosen: [...vorher.dosen, { wirkstoff: 'semaglutid', mg: 7.2, datum: '2026-12-01' }] }
const NEIN = { W1: false, W2: false }

describe('Semaglutid 7,2 mg', () => {
  it('steht als letzte Stufe im Regelwerk und wird mit Komma angezeigt', () => {
    expect(wirkstoffVon('semaglutid').dosisstufenMg).toEqual([0.25, 0.5, 1, 1.7, 2.4, 7.2])
    expect(formatMg(7.2)).toBe('7,2 mg')
  })
  it('lässt sich nach 2,4 mg als Erhöhung eintragen', () => {
    const html = renderToStaticMarkup(<DosisAendern daten={vorher} sichern={() => true} />)
    expect(html).toContain('7,2 mg')
  })
  it('zählt die Tage ab dem Datum dieser Erhöhung', () => {
    const tag = new Date(2026, 11, 11)
    expect(neuerEintrag(vorher, {}, NEIN, tag).tageSeitErhoehung).toBe(101)
    const eintrag = neuerEintrag(nachher, {}, NEIN, tag)
    expect([eintrag.tageSeitErhoehung, eintrag.dosis.mg]).toEqual([10, 7.2])
  })
  it('erscheint in Start, Verlauf und Bericht', () => {
    const daten = { ...nachher, eintraege: [neuerEintrag(nachher, {}, NEIN, new Date(2026, 11, 11))] }
    expect(bisherigeStufen(daten.dosen, 'semaglutid')).toEqual([2.4, 7.2])
    expect(renderToStaticMarkup(<Start daten={daten} sichern={() => true} beispielLaden={() => {}} />)).toContain('7,2 mg, aktuelle Stufe')
    expect(renderToStaticMarkup(<Verlauf daten={daten} sichern={() => true} />)).toContain('<strong>7,2 mg</strong>')
    expect(berichtPdf(berichtInhalt(daten)).output()).toContain('Semaglutid 7,2 mg, seit 01.12.2026')
  })
  it('alte Daten mit 2,4 mg und neue mit 7,2 mg laden unverändert', () => {
    for (const daten of [vorher, nachher]) expect(pruefeDaten(daten)).toEqual({ daten, befund: { entfernt: 0, korrigiert: 0, angaben: false } })
  })
})

describe('Dosis senken', () => {
  const dosen: AppDaten['dosen'] = [
    { wirkstoff: 'tirzepatid', mg: 5, datum: '2026-10-01' },
    { wirkstoff: 'tirzepatid', mg: 7.5, datum: '2026-11-01' },
  ]
  const gesenkt: AppDaten = { ...vorher, dosen: [...dosen, { wirkstoff: 'tirzepatid', mg: 5, datum: '2026-12-01' }] }

  it('bietet höhere und niedrigere Stufen an, nur nicht die aktuelle', () => {
    const html = renderToStaticMarkup(<DosisAendern daten={{ ...vorher, dosen }} sichern={() => true} />)
    const stufen = [...html.matchAll(/type="radio"/g)].length
    expect(stufen).toBe(wirkstoffVon('tirzepatid').dosisstufenMg.length - 1)
    expect(html).toContain('>5 mg<')
    expect(html).toContain('>10 mg<')
    expect(html).toContain('die deine Ärztin oder dein Arzt festgelegt hat')
  })
  it('zählt die Tage weiter ab der letzten Erhöhung', () => {
    expect(letzteErhoehung(gesenkt.dosen).datum).toBe('2026-11-01')
    const eintrag = neuerEintrag(gesenkt, {}, NEIN, new Date(2026, 11, 11))
    expect([eintrag.tageSeitErhoehung, eintrag.dosis.mg]).toEqual([40, 5])
  })
  it('setzt Regel B3 nach einer Senkung nicht aus, fachlich bestätigt', () => {
    // Senkung vor 10 Tagen, letzte Erhöhung vor 40 Tagen
    const maessig = { uebelkeit: { haeufigkeit: 1, schwere: 2, beeintraechtigung: 1 } }
    const tag = new Date(2026, 11, 11)
    const eintrag = neuerEintrag(gesenkt, maessig, NEIN, tag)
    expect([eintrag.stufe, eintrag.regel]).toEqual([2, 'B3'])
    // Zum Vergleich: 10 Tage nach einer Erhöhung greift B3 noch nicht
    const erhoeht: AppDaten = { ...gesenkt, dosen: [...dosen, { wirkstoff: 'tirzepatid', mg: 10, datum: '2026-12-01' }] }
    expect(neuerEintrag(erhoeht, maessig, NEIN, tag).stufe).toBe(1)
  })
  it('zählt nach einer erneuten Erhöhung ab dieser', () => {
    expect(letzteErhoehung([...gesenkt.dosen, { wirkstoff: 'tirzepatid', mg: 7.5, datum: '2026-12-20' }]).datum).toBe('2026-12-20')
  })
  it('gilt ohne Erhöhung der Beginn, auch nach einem Wechsel des Wirkstoffs', () => {
    expect(letzteErhoehung([dosen[1], { wirkstoff: 'tirzepatid', mg: 5, datum: '2026-12-01' }])).toBe(dosen[1])
    expect(letzteErhoehung([...dosen, { wirkstoff: 'semaglutid', mg: 0.25, datum: '2026-12-01' }]).datum).toBe('2026-12-01')
  })
  it('zeigt die gesenkte Stufe als aktuelle in Start, Verlauf und Bericht', () => {
    const start = renderToStaticMarkup(<Start daten={gesenkt} sichern={() => true} beispielLaden={() => {}} />)
    expect(start).toContain('5 mg, aktuelle Stufe')
    expect(start).toContain('7,5 mg, frühere Stufe')
    expect(start).toContain('Diese Dosis gilt seit 01.12.2026')
    expect(renderToStaticMarkup(<Verlauf daten={gesenkt} sichern={() => true} />)).toContain('seit 01.12.2026')
    expect(berichtInhalt(gesenkt).dosen.at(-1)).toBe('Tirzepatid 5 mg, seit 01.12.2026')
    expect(pruefeDaten(gesenkt)?.daten).toEqual(gesenkt)
  })
})
