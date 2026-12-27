import { expect, it } from 'vitest'
import { sofortUebernehmen } from './aktualisierung'

it('übernimmt eine neue Fassung nur direkt nach dem Öffnen und nie während eines Eintrags', () => {
  expect(sofortUebernehmen(800, '')).toBe(true)
  expect(sofortUebernehmen(800, '#/verlauf')).toBe(true)
  expect(sofortUebernehmen(60_000, '#/start')).toBe(false)
  expect(sofortUebernehmen(800, '#/eintrag')).toBe(false)
})
