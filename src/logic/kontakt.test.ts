import { expect, it } from 'vitest'
import { buchungsweg, gehoertZu, pruefeLink, pruefeTelefon, telLink } from './kontakt'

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
it('führt je nach Auswahl zum Anbieter, zum eigenen Link oder zeigt keinen Knopf', () => {
  const e = { praxisTelefon: '', terminportal: '', videosprechstunde: '', erinnerungTag: 0, erinnerungZeit: '18:00' }
  const eigen = 'https://praxis.example/termin'
  expect(buchungsweg(e, 'terminportal')).toEqual({ url: 'https://www.doctolib.de/', eigen: false })
  expect(buchungsweg(e, 'videosprechstunde')).toEqual({ url: 'https://www.teleclinic.com/', eigen: false })
  expect(buchungsweg({ ...e, terminportal: eigen }, 'terminportal')).toEqual({ url: eigen, eigen: true })
  expect(buchungsweg({ ...e, terminportal: eigen, terminportalWahl: 'anbieter' }, 'terminportal')?.eigen).toBe(false)
  expect(buchungsweg({ ...e, terminportal: eigen, terminportalWahl: 'aus' }, 'terminportal')).toBeNull()
})
