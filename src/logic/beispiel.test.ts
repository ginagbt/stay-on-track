import { describe, expect, it } from 'vitest'
import { beispieldaten } from './beispiel'
import { berichtInhalt } from './bericht'
import { tageZwischen } from './datum'
import { wirkstoffVon } from './regelwerk'

const JETZT = new Date(2026, 11, 26, 9)
const FAELLE = {
  tirzepatid: { F1: [5, 5, 1, null], F4: [7.5, 10, 3, 'W2'] },
  semaglutid: { F2: [1, 42, 2, 'B3'], F3a: [0.5, 10, 2, 'B1'], F3b: [0.5, 10, 3, 'W1'] },
}

describe.each(['tirzepatid', 'semaglutid'] as const)('Beispiel %s', (wirkstoff) => {
  const { daten, faelle } = beispieldaten(wirkstoff, JETZT)

  it('enthält genau die passenden Fallbeispiele', () => {
    const ist = Object.fromEntries(
      Object.entries(faelle).map(([name, id]) => {
        const e = daten.eintraege.find((x) => x.id === id)!
        return [name, [e.dosis.mg, e.tageSeitErhoehung, e.stufe, e.regel]]
      }),
    )
    expect(ist).toEqual(FAELLE[wirkstoff])
  })
  it('bleibt bei einem Wirkstoff und steigt Stufe für Stufe', () => {
    expect(daten.dosen.every((d) => d.wirkstoff === wirkstoff)).toBe(true)
    expect(daten.eintraege.every((e) => e.dosis.wirkstoff === wirkstoff)).toBe(true)
    expect(daten.dosen.map((d) => d.mg)).toEqual(wirkstoffVon(wirkstoff).dosisstufenMg.slice(0, daten.dosen.length))
  })
  it('erhöht nicht in festem Takt, sondern erst nach abgeklungenen Beschwerden', () => {
    const abstaende = daten.dosen.slice(1).map((d, i) => tageZwischen(daten.dosen[i].datum, d.datum))
    expect(new Set(abstaende).size).toBe(abstaende.length)
    for (const d of daten.dosen.slice(1)) {
      const zuletzt = daten.eintraege.filter((e) => e.datum < d.datum).slice(-2)
      expect(zuletzt.map((e) => Object.keys(e.beschwerden).length)).toEqual([0, 0])
    }
  })
  it('alle übrigen Einträge sind Stufe 1', () => {
    const uebrige = daten.eintraege.filter((e) => !Object.values(faelle).includes(e.id))
    expect(uebrige.length).toBeGreaterThan(5)
    expect(uebrige.every((e) => e.stufe === 1)).toBe(true)
  })
  it('ist zeitlich geordnet, eindeutig und nicht in der Zukunft', () => {
    const tage = daten.eintraege.map((e) => e.datum)
    expect(tage).toEqual([...tage].sort())
    expect(new Set(daten.eintraege.map((e) => e.id)).size).toBe(tage.length)
    expect(tage.at(-1)! <= '2026-12-26').toBe(true)
  })
  it('hat keine Praxisnummer und ist im Bericht gekennzeichnet', () => {
    expect(daten.einstellungen.praxisTelefon).toBe('')
    expect(daten.beispiel).toBe(true)
    expect(berichtInhalt(daten).erstellt).toContain('Beispieldaten')
    expect(berichtInhalt({ ...daten, beispiel: undefined }).erstellt).not.toContain('Beispieldaten')
  })
})
