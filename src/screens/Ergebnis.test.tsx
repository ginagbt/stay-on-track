import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { neuerEintrag } from '../logic/eintrag'
import { regelQuelle, regelwerk } from '../logic/regelwerk'
import type { AppDaten, Warnzeichen, WirkstoffId } from '../logic/typen'
import { Ergebnis } from './Ergebnis'

const zeige = (wirkstoff: WirkstoffId, warnzeichen: Warnzeichen) => {
  const daten: AppDaten = {
    schema: 1,
    einstellungen: { praxisTelefon: '', terminportal: '', videosprechstunde: '', erinnerungTag: 0, erinnerungZeit: '18:00' },
    dosen: [{ wirkstoff, mg: 1, datum: '2026-12-01' }],
    eintraege: [],
  }
  const eintrag = neuerEintrag(daten, {}, warnzeichen, new Date(2026, 11, 10))
  return renderToStaticMarkup(<Ergebnis eintrag={eintrag} einstellungen={daten.einstellungen} />)
}

it('W2 = ja zeigt die Packungsbeilage zum Wirkstoff', () => {
  const tirzepatid = zeige('tirzepatid', { W1: false, W2: true })
  const semaglutid = zeige('semaglutid', { W1: false, W2: true })
  expect(tirzepatid).toContain('Packungsbeilage Mounjaro')
  expect(tirzepatid).not.toContain('Wegovy')
  expect(semaglutid).toContain('Packungsbeilage Wegovy')
  expect(semaglutid).not.toContain('Mounjaro')
})
it('W1 = ja zeigt die Fachinformation zum Wirkstoff', () => {
  expect(zeige('tirzepatid', { W1: true, W2: false })).toContain('Gorgojo-Martínez et al., 2022; Eli Lilly Nederland B.V., 2026<')
  expect(zeige('semaglutid', { W1: true, W2: false })).toContain('Gorgojo-Martínez et al., 2022; Novo Nordisk A/S, 2026b<')
})
it('Jede Regel hat für jeden Wirkstoff eine Quelle', () => {
  for (const r of regelwerk.regeln) for (const w of regelwerk.wirkstoffe) expect(regelQuelle(r.id, w.id)).toBeTruthy()
})
