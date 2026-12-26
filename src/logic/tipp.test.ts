import { describe, expect, it } from 'vitest'
import { tippFuerDich } from './einordnung'
import { regelwerk } from './regelwerk'
import type { Beschwerden, Eintrag, Stufe } from './typen'

const w = { haeufigkeit: 1, schwere: 1, beeintraechtigung: 1 }
const eintrag = (stufe: Stufe, beschwerden: Beschwerden, mehr: Partial<Eintrag> = {}): Eintrag => ({
  id: 'a',
  datum: '2026-12-20',
  beschwerden,
  warnzeichen: { W1: false, W2: false },
  dosis: { wirkstoff: 'tirzepatid', mg: 5, datum: '2026-12-01' },
  tageSeitErhoehung: 19,
  stufe,
  regel: null,
  ...mehr,
})
const ids = (e: Eintrag | undefined, wochen: number) => Array.from({ length: wochen }, (_, i) => tippFuerDich(e, i)?.id)

describe('Tipp für dich', () => {
  it('kommt bei Stufe 1 und 2 aus den Tipps der letzten Beschwerde und wechselt jede Woche', () => {
    const texte = regelwerk.hinweise.uebelkeit.texte
    for (const stufe of [1, 2] as const) {
      const e = eintrag(stufe, { uebelkeit: w })
      expect(texte.map((_, i) => tippFuerDich(e, i))).toEqual(texte.map((t) => ({ id: 'uebelkeit', ...t })))
      expect(tippFuerDich(e, texte.length)).toEqual(tippFuerDich(e, 0))
    }
  })
  it('wechselt bei mehreren Beschwerden reihum', () => {
    expect(ids(eintrag(1, { uebelkeit: w, durchfall: w }), 4)).toEqual(['uebelkeit', 'durchfall', 'uebelkeit', 'durchfall'])
  })
  it('ist allgemein ohne Eintrag, ohne Beschwerden und nur mit Bauchschmerzen', () => {
    for (const e of [undefined, eintrag(1, {}), eintrag(2, { bauchschmerzen: w })]) expect(new Set(ids(e, 20))).toEqual(new Set(['allgemein']))
  })
  it('lässt Bauchschmerzen neben anderen Beschwerden aus', () => {
    expect(new Set(ids(eintrag(1, { erbrechen: w, bauchschmerzen: w }), 10))).toEqual(new Set(['erbrechen']))
  })
  it('entfällt bei offener Warnkarte, nach der Abklärung ist er allgemein', () => {
    expect(tippFuerDich(eintrag(3, { erbrechen: w }), 0)).toBeNull()
    expect(tippFuerDich(eintrag(3, { erbrechen: w }, { abgeklaertAm: '2026-12-21' }), 0)?.id).toBe('allgemein')
  })
})
