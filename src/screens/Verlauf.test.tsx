import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { beispieldaten } from '../logic/beispiel'
import { laden } from '../logic/speicher'
import { Verlauf } from './Verlauf'

const zeige = (daten: Parameters<typeof Verlauf>[0]['daten']) => renderToStaticMarkup(<Verlauf daten={daten} sichern={() => true} />)

describe('Verlauf mit Sodbrennen oder Aufstoßen', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('zeigt Liste und Verlaufsbild', () => {
    const html = zeige(beispieldaten('semaglutid').daten)
    expect(html).toContain('Sodbrennen oder Aufstoßen: Schwere leicht')
    expect(html).toContain('Schwere von Sodbrennen oder Aufstoßen über die Therapiewochen')
  })
  it('lädt alte Daten ohne diese Beschwerde unverändert', () => {
    const alt = beispieldaten('tirzepatid').daten
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(alt) })
    expect(laden()).toEqual(alt)
    expect(zeige(laden()!)).not.toContain('Sodbrennen')
  })
})

describe('Fallbezeichnung', () => {
  it.each([['tirzepatid', ['F4', 'F1']], ['semaglutid', ['F2', 'F3b', 'F3a']]] as const)('steht bei Beispiel %s klein am Eintrag', (wirkstoff, faelle) => {
    expect([...zeige(beispieldaten(wirkstoff).daten).matchAll(/>Fall (?:<!-- -->)?(F\w+)</g)].map((m) => m[1])).toEqual(faelle)
  })
  it('steht nie bei eigenen Daten', () => {
    expect(zeige({ ...beispieldaten('tirzepatid').daten, beispiel: undefined })).not.toMatch(/>Fall /)
  })
})
