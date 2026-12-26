import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { version } from '../../package.json'
import { beispieldaten } from '../logic/beispiel'
import { regelwerk } from '../logic/regelwerk'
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
it('App und Regelwerk tragen dieselbe Version', () => {
  expect(regelwerk.version).toBe(version)
  expect(html).toContain(`App-Version ${version}, Regelwerk ${version}`)
})
