import type { Darstellung } from './typen'

const HINTERGRUND = { hell: '#F5F8FA', dunkel: '#0E1620' }
const system = matchMedia('(prefers-color-scheme: dark)')
let gewaehlt: Darstellung = 'auto'

function anwenden() {
  const art = gewaehlt === 'auto' ? (system.matches ? 'dunkel' : 'hell') : gewaehlt
  document.documentElement.dataset.theme = art
  // Zwei Angaben für hell und dunkel. Ist die Darstellung fest gewählt, gilt sie für beide.
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'))
    meta.content = HINTERGRUND[gewaehlt === 'auto' ? (meta.media.includes('dark') ? 'dunkel' : 'hell') : gewaehlt]
}

system.addEventListener('change', anwenden)

/** "auto" folgt der Einstellung des Handys, auch wenn sie sich später ändert */
export function setzeDarstellung(wahl: Darstellung = 'auto') {
  gewaehlt = wahl
  anwenden()
}
