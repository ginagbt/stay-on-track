import type { Darstellung } from './typen'

const HINTERGRUND = { hell: '#F5F8FA', dunkel: '#0E1620' }
const system = matchMedia('(prefers-color-scheme: dark)')
let gewaehlt: Darstellung = 'auto'

function anwenden() {
  const art = gewaehlt === 'auto' ? (system.matches ? 'dunkel' : 'hell') : gewaehlt
  document.documentElement.dataset.theme = art
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', HINTERGRUND[art])
}

system.addEventListener('change', anwenden)

/** "auto" folgt der Einstellung des Handys, auch wenn sie sich später ändert */
export function setzeDarstellung(wahl: Darstellung = 'auto') {
  gewaehlt = wahl
  anwenden()
}
