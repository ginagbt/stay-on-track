import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { neuerEintrag } from '../logic/eintrag'
import { regelQuelle, regelwerk } from '../logic/regelwerk'
import type { AppDaten, Beschwerden, Warnzeichen, WirkstoffId } from '../logic/typen'
import { Ergebnis } from './Ergebnis'

const KEINE = { W1: false, W2: false }
const leicht = { haeufigkeit: 1, schwere: 1, beeintraechtigung: 1 }
const schwer = { ...leicht, schwere: 3 }

const zeige = (wirkstoff: WirkstoffId, warnzeichen: Warnzeichen, beschwerden: Beschwerden = {}, vorher?: Beschwerden) => {
  const daten: AppDaten = {
    schema: 1,
    einstellungen: { praxisTelefon: '', terminportal: '', videosprechstunde: '', erinnerungTag: 0, erinnerungZeit: '18:00' },
    dosen: [{ wirkstoff, mg: 1, datum: '2026-12-01' }],
    eintraege: [],
  }
  const eintrag = neuerEintrag(daten, beschwerden, warnzeichen, new Date(2026, 11, 10))
  return renderToStaticMarkup(<Ergebnis eintrag={eintrag} vorheriger={vorher && { ...eintrag, id: 'vorher', beschwerden: vorher }} einstellungen={daten.einstellungen} />)
}

describe('Quellen der Warnzeichen je Wirkstoff', () => {
  const MOUNJARO = 'Fachinformation und Packungsbeilage Mounjaro (Eli Lilly Nederland B.V., 2026)'
  const WEGOVY = 'Fachinformation und Packungsbeilage Wegovy (Novo Nordisk A/S, 2026b)'
  const GORGOJO = 'Gorgojo-Martínez et al., 2022'
  const WHARTON = 'Wharton et al., 2022b, Abschnitt 2.3.2'
  it.each([
    ['W1', 'tirzepatid', [MOUNJARO, GORGOJO, WHARTON], 'Wegovy'],
    ['W1', 'semaglutid', [WEGOVY, GORGOJO, WHARTON], 'Mounjaro'],
    ['W2', 'tirzepatid', [MOUNJARO, WHARTON], 'Wegovy'],
    ['W2', 'semaglutid', [WEGOVY, WHARTON], 'Mounjaro'],
  ] as const)('%s bei %s', (id, wirkstoff, quellen, fremd) => {
    const html = zeige(wirkstoff, { W1: id === 'W1', W2: id === 'W2' })
    expect(html).toContain(`${quellen.join('; ')}<`)
    expect(html).not.toContain(fremd)
  })
})
it('Jede Regel hat für jeden Wirkstoff eine Quelle', () => {
  for (const r of regelwerk.regeln) for (const w of regelwerk.wirkstoffe) expect(regelQuelle(r.id, w.id)).toBeTruthy()
})

describe('Bauchschmerzen', () => {
  const HINWEIS = 'Für Bauchschmerzen gibt es keine eigenen Tipps.'
  it('zeigen bei Stufe 1 und 2 den eigenen Hinweis und die allgemeinen Tipps', () => {
    for (const [wert, stufe] of [[leicht, 'Stufe 1 von 3'], [schwer, 'Stufe 2 von 3']] as const) {
      const html = zeige('tirzepatid', KEINE, { bauchschmerzen: wert })
      expect(html).toContain(stufe)
      expect(html).toContain(HINWEIS)
      expect(html).toContain('Nimm dir beim Essen Zeit und iss langsam.')
    }
  })
  it('zeigen den Hinweis nicht bei Stufe 3 und nicht ohne Bauchschmerzen', () => {
    expect(zeige('tirzepatid', { W1: false, W2: true }, { bauchschmerzen: schwer })).not.toContain(HINWEIS)
    expect(zeige('tirzepatid', KEINE, { uebelkeit: leicht })).not.toContain(HINWEIS)
  })
})

it('Der beruhigende Zusatz steht nur bei Stufe 1 mit Beschwerden', () => {
  const ZUSATZ = 'Leichte bis mäßige Beschwerden heißen nicht, dass mit deiner Therapie etwas schiefläuft.'
  expect(zeige('tirzepatid', KEINE, { uebelkeit: leicht })).toContain(ZUSATZ)
  expect(zeige('tirzepatid', KEINE)).not.toContain(ZUSATZ)
  expect(zeige('tirzepatid', KEINE, { uebelkeit: schwer })).not.toContain(ZUSATZ)
  expect(zeige('tirzepatid', { W1: true, W2: false }, { uebelkeit: leicht })).not.toContain(ZUSATZ)
})

it('Bei Stufe 2 steht die Aufforderung zum Praxisgespräch nur einmal, oben im Ergebnis', () => {
  const { text, zusatz } = regelwerk.stufen[2]
  expect(zusatz?.text).toBe('Wenn die Beschwerden trotz dieser Maßnahmen anhalten, sprich zeitnah mit deiner Praxis.')
  const html = zeige('tirzepatid', KEINE, { uebelkeit: schwer })
  expect(html).toContain('Stufe 2 von 3')
  expect(html).toContain(text)
  expect(html).toContain('Weitere Hinweise')
  expect(html).not.toContain(zusatz!.text)
})

it('Bei Stufe 1 mit Beschwerden steht der Satz unter „Weitere Hinweise“, mit Quelle im Regelwerk', () => {
  const { zusatz } = regelwerk.stufen[1]
  expect(zusatz).toEqual({
    text: 'Wenn die Beschwerden trotz dieser Maßnahmen anhalten, sprich zeitnah mit deiner Praxis.',
    quelle: 'Gorgojo-Martínez et al., 2022',
  })
  for (const beschwerden of [{ uebelkeit: leicht }, { bauchschmerzen: leicht }]) {
    const html = zeige('tirzepatid', KEINE, beschwerden)
    expect(html).toContain('Stufe 1 von 3')
    const aufklapper = html.slice(html.indexOf('Weitere Hinweise'))
    expect(aufklapper.slice(0, aufklapper.indexOf('</details>'))).toContain(zusatz!.text)
  }
  expect(zeige('tirzepatid', KEINE)).not.toContain(zusatz!.text)
  expect(zeige('tirzepatid', { W1: true, W2: false }, { uebelkeit: leicht })).not.toContain(zusatz!.text)
})

it('Die Vergleichskarte steht bei Stufe 1 und 2, nicht bei Stufe 3 und nicht beim ersten Eintrag', () => {
  const KARTE = 'Im Vergleich zu deinem letzten Eintrag'
  const vorher = { uebelkeit: schwer }
  expect(zeige('tirzepatid', KEINE, { uebelkeit: leicht }, vorher)).toContain(KARTE)
  expect(zeige('tirzepatid', KEINE, { uebelkeit: schwer }, vorher)).toContain('Übelkeit: gleich wie beim letzten Mal')
  expect(zeige('tirzepatid', { W1: true, W2: false }, { uebelkeit: schwer }, vorher)).not.toContain(KARTE)
  expect(zeige('tirzepatid', KEINE, { uebelkeit: leicht })).not.toContain(KARTE)
})

it('Quellen von Tipps und Hinweisen stehen erst nach dem Antippen da', () => {
  const html = zeige('tirzepatid', KEINE, { uebelkeit: leicht, bauchschmerzen: leicht })
  expect(html).toContain('aria-expanded="false"')
  expect(html).not.toMatch(/Gorgojo|Wharton|Mozaffarian|Saha/)
  expect(html).toContain('Fachliche Empfehlung, ersetzt keine ärztliche Beratung')
})

it.each([
  ['B1', { uebelkeit: schwer }, undefined, 'Quelle: Basch et al. (2016), aus der Krebsmedizin übertragen'],
  ['B2', { uebelkeit: { ...leicht, schwere: 2 } }, { uebelkeit: leicht }, 'Quelle: in Anlehnung an Basch et al. (2016), aus der Krebsmedizin übertragen'],
  ['B3', { uebelkeit: { ...leicht, schwere: 2 } }, undefined, 'Eigene Festlegung, wird von Fachleuten geprüft'],
  ['B4', { uebelkeit: { ...leicht, beeintraechtigung: 3 } }, undefined, 'Eigene Festlegung, wird von Fachleuten geprüft'],
] as const)('Quellenzeile zu %s', (id, beschwerden, vorher, zeile) => {
  const daten: AppDaten = {
    schema: 1,
    einstellungen: { praxisTelefon: '', terminportal: '', videosprechstunde: '', erinnerungTag: 0, erinnerungZeit: '18:00' },
    dosen: [{ wirkstoff: 'tirzepatid', mg: 5, datum: id === 'B3' ? '2026-11-01' : '2026-12-01' }],
    eintraege: [],
  }
  if (vorher) daten.eintraege = [neuerEintrag(daten, vorher, KEINE, new Date(2026, 11, 5))]
  const eintrag = neuerEintrag(daten, beschwerden, KEINE, new Date(2026, 11, 10))
  expect(eintrag.regel).toBe(id)
  const html = renderToStaticMarkup(<Ergebnis eintrag={eintrag} einstellungen={daten.einstellungen} />)
  expect(html).toContain(`Regel ${id}<br/>${zeile}</p>`)
})
