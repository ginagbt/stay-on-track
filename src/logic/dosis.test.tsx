import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { bisherigeStufen } from '../components/Strecke'
import { DosisErhoeht } from '../screens/DosisErhoeht'
import { Start } from '../screens/Start'
import { Verlauf } from '../screens/Verlauf'
import { berichtInhalt } from './bericht'
import { neuerEintrag } from './eintrag'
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
    const html = renderToStaticMarkup(<DosisErhoeht daten={vorher} sichern={() => true} />)
    expect(html).toContain('7,2 mg')
    expect(html).not.toContain('keine höhere Dosisstufe')
    expect(renderToStaticMarkup(<DosisErhoeht daten={nachher} sichern={() => true} />)).toContain('keine höhere Dosisstufe')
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
    expect(renderToStaticMarkup(<Start daten={daten} sichern={() => true} />)).toContain('7,2 mg, aktuelle Stufe')
    expect(renderToStaticMarkup(<Verlauf daten={daten} sichern={() => true} />)).toContain('<strong>7,2 mg</strong>')
    expect(berichtPdf(berichtInhalt(daten)).output()).toContain('Semaglutid 7,2 mg, seit 01.12.2026')
  })
  it('alte Daten mit 2,4 mg und neue mit 7,2 mg laden unverändert', () => {
    for (const daten of [vorher, nachher]) expect(pruefeDaten(daten)).toEqual({ daten, befund: { entfernt: 0, korrigiert: 0, angaben: false } })
  })
})
