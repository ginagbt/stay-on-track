import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { heute } from '../logic/datum'
import { bestaetigeAbklaerung, neuerEintrag } from '../logic/eintrag'
import type { AppDaten } from '../logic/typen'
import { Bericht } from './Bericht'
import { Heute } from './Heute'

const leer: AppDaten = {
  schema: 1,
  einstellungen: { praxisTelefon: '', terminportal: '', videosprechstunde: '', erinnerungTag: 0, erinnerungZeit: '18:00' },
  dosen: [{ wirkstoff: 'tirzepatid', mg: 5, datum: heute() }],
  eintraege: [],
}
const eintrag = neuerEintrag(leer, {}, { W1: true, W2: false })
const offen: AppDaten = { ...leer, eintraege: [eintrag] }
const bestaetigt = bestaetigeAbklaerung(offen, eintrag.id, new Date(2026, 11, 26))
const zeige = (daten: AppDaten) => renderToStaticMarkup(<Heute daten={daten} sichern={() => true} />)
const ZEILE = 'Letzter Eintrag: Abklären lassen · ärztlich abgeklärt'

describe('Warnkarte nach Stufe 3', () => {
  it('steht, solange die Abklärung nicht bestätigt ist', () => {
    const html = zeige(offen)
    expect(html).toContain('112 anrufen')
    expect(html).toContain('Ich habe das abklären lassen')
    expect(html).not.toContain(ZEILE)
    expect(html).not.toContain('Tipp der Woche')
  })
  it('wird nach der Bestätigung zur Zeile, die Stufe bleibt 3', () => {
    expect(bestaetigt.eintraege[0]).toEqual({ ...eintrag, stufe: 3, abgeklaertAm: '2026-12-26' })
    const html = zeige(bestaetigt)
    expect(html).toContain(ZEILE)
    expect(html).not.toContain('112 anrufen')
    expect(html).toContain('Tipp der Woche')
    expect(html).toContain('Anrufen, Termin, Video')
    expect(html).not.toContain('Du bist auf Kurs')
  })
  it('verschwindet samt Zeile mit dem nächsten Eintrag', () => {
    const danach = { ...bestaetigt, eintraege: [...bestaetigt.eintraege, neuerEintrag(bestaetigt, {}, { W1: false, W2: false })] }
    expect(zeige(danach)).not.toContain(ZEILE)
    expect(zeige(danach)).toContain('Du bist auf Kurs')
  })
  it('Bericht zeigt Stufe 3 und das Datum der Abklärung', () => {
    const html = renderToStaticMarkup(<Bericht daten={bestaetigt} />)
    expect(html).toContain('Stufe 3: Abklären lassen (Regel W1)')
    expect(html).toContain('ärztlich abgeklärt am 26.12.2026')
  })
})
