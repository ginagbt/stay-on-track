import { expect, it } from 'vitest'
import { gehoertZu, pruefeLink, pruefeTelefon, telLink } from './kontakt'

it('prüft Links', () => {
  expect(pruefeLink('')).toBe('')
  expect(pruefeLink('praxis.example/termin')).toBe('https://praxis.example/termin')
  expect(pruefeLink('javascript:alert(1)')).toBeNull()
  expect(pruefeLink('kein link')).toBeNull()
})
it('prüft Telefonnummern', () => {
  expect(pruefeTelefon('0221 / 123-45')).toBe('0221 / 123-45')
  expect(pruefeTelefon('abc')).toBeNull()
  expect(telLink('+49 (0)221 123-45')).toBe('tel:+4922112345')
})
it('erkennt den Anbieter nur an der echten Domain', () => {
  expect(gehoertZu('https://www.doctolib.de/praxis/koeln/beispiel', 'doctolib.de')).toBe(true)
  expect(gehoertZu('https://doctolib.de.example.com/', 'doctolib.de')).toBe(false)
  expect(gehoertZu('https://meindoctolib.de/', 'doctolib.de')).toBe(false)
  expect(gehoertZu('', 'doctolib.de')).toBe(false)
})
