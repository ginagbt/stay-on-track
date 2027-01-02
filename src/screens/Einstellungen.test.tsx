import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { version } from '../../package.json'
import { beispieldaten } from '../logic/beispiel'
import { regelQuelle, regelwerk } from '../logic/regelwerk'
import { Einstellungen } from './Einstellungen'

const nichts = () => {}
const html = renderToStaticMarkup(
  <Einstellungen daten={beispieldaten('tirzepatid').daten} sichern={() => true} loeschen={nichts} beispielLaden={nichts} beispielEntfernen={nichts} />,
)

it('Die Quellenübersicht nennt jede Quelle aus dem Regelwerk', () => {
  expect(html).toContain('Mozaffarian et al., 2025')
  expect(html).toContain('Wharton et al., 2022b')
  for (const h of Object.values(regelwerk.hinweise))
    for (const t of [...h.texte, ...(h.stattTipps ? [h.stattTipps] : [])]) for (const q of t.quelle.split('; ')) expect(html).toContain(q)
})
it('Die Quellenübersicht zeigt W1 und W2 passend zum Wirkstoff', () => {
  for (const id of ['W1', 'W2']) expect(html).toContain(`Regel ${id}: ${regelQuelle(id, 'tirzepatid')}<`)
  expect(html).toContain('Fachinformation und Packungsbeilage Mounjaro (Eli Lilly Nederland B.V., 2026)')
  expect(html).not.toContain('Wegovy')
})
it('App und Regelwerk tragen dieselbe Version', () => {
  expect(regelwerk.version).toBe(version)
  expect(html).toContain(`App-Version ${version}, Regelwerk ${version}`)
})
it('zeigt Logo, Schalter für den Begleiter (an) und den Praxisnamen über der Nummer', () => {
  expect(html).toContain('aria-label="Stay on Track"')
  expect(html).toMatch(/Begleiter anzeigen<\/span><input type="checkbox" role="switch" checked=""/)
  expect(html.indexOf('Name der Praxis')).toBeGreaterThan(0)
  expect(html.indexOf('Name der Praxis')).toBeLessThan(html.indexOf('Telefonnummer der Praxis'))
  expect(html).not.toContain('Praxisnummer')
})

it('Die Quellenübersicht erklärt, woher B1 und B2 kommen', () => {
  expect(html).toContain(
    'Basch et al. (2016): Schwelle für B1 (ab schwer) und Prinzip von B2 (Zunahme) stammen aus dem Symptom-Monitoring in der Krebsmedizin. Dort wurde das Behandlungsteam informiert. Für die GLP-1-Therapie ist das nicht eigens geprüft.',
  )
})
