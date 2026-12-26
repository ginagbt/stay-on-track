import { expect, it, vi } from 'vitest'

vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {} }))
const { zielVon } = await import('./App')

it('Alte Adresse #/heute führt auf #/start, andere bleiben gleich', () => {
  expect(zielVon('#/heute')).toBe('start')
  expect(zielVon('#/start')).toBe('start')
  expect(zielVon('#/ergebnis/123')).toBe('ergebnis/123')
  expect(zielVon('')).toBe('')
})
