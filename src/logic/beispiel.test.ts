import { describe, expect, it } from 'vitest'
import { beispieldaten } from './beispiel'
import { berichtInhalt } from './bericht'

const { daten, faelle } = beispieldaten(new Date(2026, 11, 26, 9))
const fall = (name: string) => {
  const e = daten.eintraege.find((x) => x.id === faelle[name])!
  return [e.dosis.wirkstoff, e.dosis.mg, e.tageSeitErhoehung, e.stufe, e.regel]
}

describe('Beispieldaten', () => {
  it('enthalten je einen Eintrag zu F1, F2, F3a, F3b und F4', () => {
    expect(fall('F1')).toEqual(['tirzepatid', 5, 5, 1, null])
    expect(fall('F2')).toEqual(['semaglutid', 1, 42, 2, 'B3'])
    expect(fall('F3a')).toEqual(['semaglutid', 0.5, 10, 2, 'B1'])
    expect(fall('F3b')).toEqual(['semaglutid', 0.5, 10, 3, 'W1'])
    expect(fall('F4').slice(0, 2)).toEqual(['tirzepatid', 7.5])
    expect(fall('F4').slice(3)).toEqual([3, 'W2'])
  })
  it('alle übrigen Einträge sind Stufe 1', () => {
    const uebrige = daten.eintraege.filter((e) => !Object.values(faelle).includes(e.id))
    expect(uebrige.length).toBeGreaterThan(5)
    expect(uebrige.every((e) => e.stufe === 1)).toBe(true)
  })
  it('sind zeitlich geordnet, eindeutig und nicht in der Zukunft', () => {
    const tage = daten.eintraege.map((e) => e.datum)
    expect(tage).toEqual([...tage].sort())
    expect(new Set(daten.eintraege.map((e) => e.id)).size).toBe(tage.length)
    expect(tage.at(-1)! <= '2026-12-26').toBe(true)
  })
  it('sind auch im Bericht gekennzeichnet', () => {
    expect(daten.beispiel).toBe(true)
    expect(berichtInhalt(daten).erstellt).toContain('Beispieldaten')
    expect(berichtInhalt({ ...daten, beispiel: undefined }).erstellt).not.toContain('Beispieldaten')
  })
})
