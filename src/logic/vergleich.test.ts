import { describe, expect, it } from 'vitest'
import type { Beschwerden } from './typen'
import { vergleiche } from './vergleich'

const w = (schwere: number, haeufigkeit = 1, beeintraechtigung = 1) => ({ haeufigkeit, schwere, beeintraechtigung })
const texte = (jetzt: Beschwerden, vorher?: Beschwerden) => vergleiche(jetzt, vorher).map((z) => z.text)

describe('Vergleich mit dem letzten Eintrag', () => {
  it('leichter', () => expect(texte({ uebelkeit: w(1) }, { uebelkeit: w(2) })).toEqual(['Übelkeit: leichter als beim letzten Mal']))
  it('gleich', () => expect(texte({ uebelkeit: w(2) }, { uebelkeit: w(2) })).toEqual(['Übelkeit: gleich wie beim letzten Mal']))
  it('stärker', () => expect(texte({ uebelkeit: w(3) }, { uebelkeit: w(2) })).toEqual(['Übelkeit: stärker als beim letzten Mal']))
  it('neu', () => expect(texte({ uebelkeit: w(1) }, {})).toEqual(['Übelkeit: neu seit deinem letzten Eintrag']))
  it('weg', () => expect(texte({}, { verstopfung: w(1) })).toEqual(['Verstopfung: seit deinem letzten Eintrag nicht mehr eingetragen']))

  it('zählt nur die Schwere, nicht Häufigkeit oder Beeinträchtigung', () => {
    expect(vergleiche({ uebelkeit: w(2, 4, 4) }, { uebelkeit: w(2, 1, 1) })[0].richtung).toBe('gleich')
  })
  it('zeigt mehrere Beschwerden in der Reihenfolge des Regelwerks', () => {
    const zeilen = vergleiche({ sodbrennen: w(1), uebelkeit: w(1) }, { durchfall: w(2), uebelkeit: w(2) })
    expect(zeilen.map((z) => [z.id, z.richtung])).toEqual([['uebelkeit', 'leichter'], ['durchfall', 'weg'], ['sodbrennen', 'neu']])
  })
  it('ist leer ohne vorherigen Eintrag und wenn beide ohne Beschwerden sind', () => {
    expect(texte({ uebelkeit: w(2) })).toEqual([])
    expect(texte({}, {})).toEqual([])
  })
})
