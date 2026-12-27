import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { beispieldaten } from './beispiel'
import { heute } from './datum'
import { ladeEntwurf, merkeEntwurf } from './entwurf'
import { neuerEintrag } from './eintrag'
import { pruefeDaten } from './pruefung'
import { ladeBefund, laden } from './speicher'
import type { AppDaten } from './typen'

const NEIN = { W1: false, W2: false }
const w = (schwere: number) => ({ haeufigkeit: 1, schwere, beeintraechtigung: 1 })
const leer: AppDaten = {
  schema: 1,
  einstellungen: { vorname: '', praxisName: '', praxisTelefon: '', begleiter: true, terminportal: '', videosprechstunde: '', erinnerungTag: 0, erinnerungZeit: '18:00' },
  dosen: [{ wirkstoff: 'tirzepatid', mg: 5, datum: '2026-12-01' }],
  eintraege: [],
}
const ruhig = neuerEintrag(leer, {}, NEIN, new Date(2026, 11, 8))
const warnung = neuerEintrag(leer, {}, { W1: true, W2: false }, new Date(2026, 11, 15))
const mit = (...eintraege: unknown[]) => ({ ...leer, eintraege })
const OK = { entfernt: 0, korrigiert: 0, angaben: false }

describe('Prüfung gespeicherter Daten', () => {
  it('lässt gute Daten unverändert, auch beide Beispiele', () => {
    for (const daten of [mit(ruhig, warnung) as AppDaten, beispieldaten('tirzepatid').daten, beispieldaten('semaglutid').daten])
      expect(pruefeDaten(daten)).toEqual({ daten, befund: OK })
  })
  it('zeigt nie eine zu niedrige Stufe: W1 = ja bleibt Stufe 3', () => {
    for (const stufe of [1, 2, 7, undefined, 'x']) {
      const p = pruefeDaten(mit({ ...warnung, stufe, regel: null }))!
      expect([p.daten.eintraege[0].stufe, p.daten.eintraege[0].regel, p.befund.korrigiert]).toEqual([3, 'W1', 1])
    }
  })
  it('stellt Stufe 2 aus der gespeicherten Regel B2 wieder her, auch wenn der vorherige Eintrag gelöscht ist', () => {
    const b2 = { ...neuerEintrag(mit({ ...ruhig, beschwerden: { uebelkeit: w(1) } }) as AppDaten, { uebelkeit: w(2) }, NEIN, new Date(2026, 11, 15)) }
    expect([b2.stufe, b2.regel]).toEqual([2, 'B2'])
    expect(pruefeDaten(mit(b2))!.befund).toEqual(OK)
    expect(pruefeDaten(mit({ ...b2, stufe: 1 }))!.daten.eintraege[0]).toEqual(b2)
  })
  it('lässt nur beschädigte Einträge weg', () => {
    const kaputt = [null, 'x', {}, { ...ruhig, beschwerden: undefined }, { ...ruhig, warnzeichen: {} }, { ...ruhig, datum: '2026-13-40' }, { ...ruhig, beschwerden: { uebelkeit: { schwere: 9 } } }]
    const p = pruefeDaten(mit(ruhig, ...kaputt, warnung))!
    expect(p.daten.eintraege).toEqual([ruhig, warnung])
    expect(p.befund).toEqual({ ...OK, entfernt: kaputt.length })
  })
  it('rettet eine verlorene Dosis aus dem letzten Eintrag', () => {
    const p = pruefeDaten({ ...mit(ruhig), dosen: [{ wirkstoff: 'xy', mg: 5 }] })!
    expect(p.daten.dosen).toEqual([ruhig.dosis])
    expect(p.befund.angaben).toBe(true)
    expect(pruefeDaten({ ...leer, dosen: [] })).toBeNull()
  })
  it('ersetzt beschädigte Einstellungen, ältere Daten ohne neue Felder sind in Ordnung', () => {
    const p = pruefeDaten({ ...leer, einstellungen: { ...leer.einstellungen, erinnerungTag: 12, terminportal: 'javascript:alert(1)' } })!
    expect([p.daten.einstellungen.erinnerungTag, p.daten.einstellungen.terminportal, p.befund.angaben]).toEqual([0, '', true])
    const { vorname: _, ...alt } = leer.einstellungen
    expect(pruefeDaten({ ...leer, einstellungen: alt })!.befund).toEqual(OK)
  })
  it('lädt alte Daten ohne Praxisname und Begleiter fehlerfrei: Name leer, Begleiter an', () => {
    const { praxisName: _, begleiter: __, ...alt } = leer.einstellungen
    expect(pruefeDaten({ ...mit(ruhig), einstellungen: alt })).toEqual({ daten: mit(ruhig), befund: OK })
  })
  it('behält Praxisname und ausgeschalteten Begleiter, ersetzt beschädigte Werte', () => {
    const neu = { ...leer, einstellungen: { ...leer.einstellungen, praxisName: 'Praxis Muster', begleiter: false } }
    expect(pruefeDaten(neu)).toEqual({ daten: neu, befund: OK })
    const p = pruefeDaten({ ...leer, einstellungen: { ...leer.einstellungen, praxisName: 5, begleiter: 'ja' } })!
    expect([p.daten, p.befund.angaben]).toEqual([leer, true])
  })
})

describe('Speicher', () => {
  let speicher: Map<string, string>
  beforeEach(() => {
    speicher = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => speicher.get(k) ?? null,
      setItem: (k: string, v: string) => void speicher.set(k, v),
      removeItem: (k: string) => void speicher.delete(k),
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('bewahrt das Original als Kopie und meldet die Reparatur', () => {
    const roh = JSON.stringify(mit(ruhig, { id: 'kaputt' }))
    speicher.set('stay-on-track', roh)
    expect(laden()!.eintraege).toEqual([ruhig])
    expect(speicher.get('stay-on-track-unlesbar')).toBe(roh)
    expect(ladeBefund()).toEqual({ ...OK, entfernt: 1 })
    expect(laden()!.eintraege).toEqual([ruhig])
    expect(ladeBefund()!.entfernt).toBe(1)
  })
  it('merkt einen angefangenen Eintrag nur für heute', () => {
    const e = { nummer: 2, gewaehlt: ['uebelkeit' as const], werte: { uebelkeit: { haeufigkeit: 2 } }, warn: {}, notiz: '' }
    merkeEntwurf(e)
    expect(ladeEntwurf()).toEqual({ ...e, datum: heute() })
    speicher.set('stay-on-track-entwurf', JSON.stringify({ ...e, datum: '2020-01-01' }))
    expect(ladeEntwurf()).toBeNull()
    speicher.set('stay-on-track-entwurf', JSON.stringify({ ...e, datum: heute(), werte: { uebelkeit: { haeufigkeit: 99 } } }))
    expect(ladeEntwurf()).toBeNull()
    speicher.set('stay-on-track-entwurf', '{kaputt')
    expect(ladeEntwurf()).toBeNull()
    merkeEntwurf({ ...e, gewaehlt: [] })
    expect(speicher.size).toBe(0)
  })
})
