import { describe, expect, it } from 'vitest'
import { mitSonstiges, neuerEintrag } from './eintrag'
import type { AppDaten } from './typen'

const daten: AppDaten = {
  schema: 1,
  einstellungen: { praxisTelefon: '', terminportal: '', videosprechstunde: '', erinnerungTag: 0, erinnerungZeit: '18:00' },
  dosen: [{ wirkstoff: 'tirzepatid', mg: 5, datum: '2026-12-01' }],
  eintraege: [],
}
const eintrag = neuerEintrag(daten, { uebelkeit: { haeufigkeit: 1, schwere: 1, beeintraechtigung: 1 } }, { W1: false, W2: false }, new Date(2026, 11, 10))

describe('Notiz „Sonstiges“', () => {
  it('ändert nichts an der Einordnung', () => {
    const mit = mitSonstiges(eintrag, 'sehr starke Schmerzen, Erbrechen')
    expect(mit).toEqual({ ...eintrag, sonstiges: 'sehr starke Schmerzen, Erbrechen' })
    expect([mit.stufe, mit.regel]).toEqual([1, null])
  })
  it('ist freiwillig und höchstens 200 Zeichen lang', () => {
    expect(mitSonstiges(eintrag, '  \n ')).toBe(eintrag)
    expect(mitSonstiges(eintrag, ' Zeile 1\nZeile 2 ').sonstiges).toBe('Zeile 1 Zeile 2')
    expect(mitSonstiges(eintrag, 'x'.repeat(300)).sonstiges).toHaveLength(200)
  })
})
