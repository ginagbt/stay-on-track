import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { auftrittGezeigt, meldeEintrag } from '../logic/begleiter'
import { beispieldaten } from '../logic/beispiel'
import { heute } from '../logic/datum'
import { neuerEintrag } from '../logic/eintrag'
import type { AppDaten, Beschwerden } from '../logic/typen'
import { Ergebnis } from '../screens/Ergebnis'
import { Start } from '../screens/Start'
import { KontaktWeg } from './KontaktWeg'

const leer: AppDaten = {
  schema: 1,
  einstellungen: { praxisTelefon: '0221 123', terminportal: '', videosprechstunde: '', erinnerungTag: 0, erinnerungZeit: '18:00' },
  dosen: [{ wirkstoff: 'tirzepatid', mg: 5, datum: heute() }],
  eintraege: [],
}
const nach = (beschwerden: Beschwerden, W1 = false): AppDaten => ({ ...leer, eintraege: [neuerEintrag(leer, beschwerden, { W1, W2: false })] })
const start = (daten: AppDaten) => renderToStaticMarkup(<Start daten={daten} sichern={() => true} beispielLaden={() => {}} />)
const figur = (daten: AppDaten) => start(daten).match(/<span class="begleiter.*?<\/svg><\/span>/)?.[0]
const schwer = { uebelkeit: { haeufigkeit: 4, schwere: 4, beeintraechtigung: 4 } }

describe('Begleitfigur', () => {
  beforeEach(auftrittGezeigt)

  it('steht auf dem Startbildschirm, für Vorleseprogramme unsichtbar', () => {
    expect(figur(leer)).toContain('aria-hidden="true"')
  })
  it('erscheint nie auf Ergebnisbildschirmen, bei keiner Stufe', () => {
    const eintraege = [...beispieldaten('tirzepatid').daten.eintraege, ...beispieldaten('semaglutid').daten.eintraege]
    expect(new Set(eintraege.map((e) => e.stufe))).toEqual(new Set([1, 2, 3]))
    for (const e of eintraege) expect(renderToStaticMarkup(<Ergebnis eintrag={e} einstellungen={leer.einstellungen} />)).not.toContain('begleiter')
  })
  it('verschwindet mit dem Schalter und ist ohne Angabe an', () => {
    expect(figur({ ...leer, einstellungen: { ...leer.einstellungen, begleiter: false } })).toBeUndefined()
    expect(figur({ ...leer, einstellungen: { ...leer.einstellungen, begleiter: true } })).toBe(figur(leer))
  })
  it('hält in Ruhe den Kalender ohne Häkchen, ob fällig oder nicht', () => {
    expect(figur(leer)).toContain('pose-kalender')
    expect(figur(leer)).not.toContain('f-haken')
    expect(figur(nach({}))).toBe(figur(leer))
  })
  it('grüßt nur beim Öffnen und zeigt nach einem Eintrag einmal das Häkchen', async () => {
    vi.resetModules()
    const frisch = await import('../logic/begleiter')
    expect(frisch.naechsterAuftritt()).toBe('gruss')
    frisch.auftrittGezeigt()
    expect(frisch.naechsterAuftritt()).toBeNull()
    frisch.meldeEintrag()
    expect(frisch.naechsterAuftritt()).toBe('eintrag')
    frisch.auftrittGezeigt()
    expect(frisch.naechsterAuftritt()).toBeNull()
  })
  it('reagiert bei jeder Stufe gleich', () => {
    meldeEintrag()
    const faelle = [nach({}), nach(schwer), nach({}, true)]
    expect(faelle.map((d) => d.eintraege[0].stufe)).toEqual([1, 2, 3])
    expect(figur(faelle[0])).toContain('f-haken')
    for (const d of faelle) expect(figur(d)).toBe(figur(faelle[0]))
  })
})

it('Der Anrufknopf nennt die Praxis beim Namen, sonst „Eigene Praxis“', () => {
  const knopf = (praxisName?: string) => renderToStaticMarkup(<KontaktWeg art="praxis" e={{ ...leer.einstellungen, praxisName }} stufe={2} />)
  expect(knopf('Praxis Muster')).toContain('Praxis Muster anrufen')
  expect(knopf('Praxis Muster')).not.toContain('Eigene Praxis')
  for (const ohne of [undefined, '']) expect(knopf(ohne)).toContain('Eigene Praxis anrufen')
})
