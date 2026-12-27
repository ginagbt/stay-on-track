import { describe, expect, it } from 'vitest'
import { formatTag, heute, plusTage, tageZwischen, wocheneintrag, wochennummer } from './datum'
import { einordnen, hinweiseAufteilen, hinweiseFuer, type Eingabe } from './einordnung'
import { regelwerk, skalenwert } from './regelwerk'
import type { Bewertung } from './typen'

const bewertung = (schwere: string, haeufigkeit = 'gelegentlich', beeintraechtigung = 'ein wenig'): Bewertung => ({
  haeufigkeit: skalenwert('haeufigkeit', haeufigkeit),
  schwere: skalenwert('schwere', schwere),
  beeintraechtigung: skalenwert('beeintraechtigung', beeintraechtigung),
})
const keine = { W1: false, W2: false }
const ergebnis = (e: Partial<Eingabe>) => {
  const { stufe, regel } = einordnen({ beschwerden: {}, warnzeichen: keine, tageSeitErhoehung: 5, ...e })
  return [stufe, regel?.id ?? null]
}
const STICHTAG = '2026-12-25'
const tageNach = (tage: number) => tageZwischen(plusTage(STICHTAG, -tage), STICHTAG)

// Wirkstoff und Dosis stehen nur im Namen: Laut Regelwerk beeinflussen sie die Stufe nicht.
describe('Fallbeispiele', () => {
  const f3 = { beschwerden: { erbrechen: bewertung('schwer', 'häufig', 'mäßig') }, tageSeitErhoehung: tageNach(10) }

  it('F1: Tirzepatid 5 mg, 5 Tage, Übelkeit mäßig -> Stufe 1', () => {
    expect(ergebnis({ beschwerden: { uebelkeit: bewertung('mäßig') }, tageSeitErhoehung: tageNach(5) })).toEqual([1, null])
  })
  it('F2: Semaglutid 1 mg, 42 Tage, Verstopfung mäßig -> Stufe 2 (B3)', () => {
    expect(ergebnis({ beschwerden: { verstopfung: bewertung('mäßig') }, tageSeitErhoehung: tageNach(42) })).toEqual([2, 'B3'])
  })
  it('F3a: Semaglutid 0,5 mg, 10 Tage, Erbrechen schwer -> Stufe 2 (B1)', () => {
    expect(ergebnis(f3)).toEqual([2, 'B1'])
  })
  it('F3b: wie F3a, W1 = ja -> Stufe 3', () => {
    expect(ergebnis({ ...f3, warnzeichen: { W1: true, W2: false } })).toEqual([3, 'W1'])
  })
  it('F4: Tirzepatid 7,5 mg, W2 = ja -> Stufe 3', () => {
    expect(ergebnis({ warnzeichen: { W1: false, W2: true } })).toEqual([3, 'W2'])
  })
})

describe('Regeln im Einzelnen', () => {
  it('B2: Schwere steigt gegenüber dem vorherigen Eintrag -> Stufe 2', () => {
    expect(ergebnis({ beschwerden: { uebelkeit: bewertung('mäßig') }, vorherige: { uebelkeit: bewertung('leicht') } })).toEqual([2, 'B2'])
  })
  it('B2 greift nicht bei gleicher oder sinkender Schwere', () => {
    for (const jetzt of ['mäßig', 'leicht'])
      expect(ergebnis({ beschwerden: { uebelkeit: bewertung(jetzt) }, vorherige: { uebelkeit: bewertung('mäßig') } })).toEqual([1, null])
  })
  it('B2 greift nicht bei einer neuen Beschwerde oder beim ersten Eintrag', () => {
    const beschwerden = { durchfall: bewertung('mäßig') }
    expect(ergebnis({ beschwerden, vorherige: { uebelkeit: bewertung('leicht') } })).toEqual([1, null])
    expect(ergebnis({ beschwerden })).toEqual([1, null])
  })
  it('B2 bleibt so: neu dazugekommen zählt nicht, eine Stufe stärker schon', () => {
    const maessig = { uebelkeit: bewertung('mäßig') }
    // Neue Beschwerde nach einem Eintrag ohne sie
    expect(ergebnis({ beschwerden: maessig, vorherige: {} })).toEqual([1, null])
    expect(ergebnis({ beschwerden: maessig, vorherige: { durchfall: bewertung('leicht') } })).toEqual([1, null])
    // Dieselbe Beschwerde, eine Stufe stärker
    expect(ergebnis({ beschwerden: maessig, vorherige: { uebelkeit: bewertung('leicht') } })).toEqual([2, 'B2'])
  })
  it('B3 greift erst nach mehr als 28 Tagen und erst ab mäßig', () => {
    const maessig = { uebelkeit: bewertung('mäßig') }
    expect(ergebnis({ beschwerden: maessig, tageSeitErhoehung: 28 })).toEqual([1, null])
    expect(ergebnis({ beschwerden: maessig, tageSeitErhoehung: 29 })).toEqual([2, 'B3'])
    expect(ergebnis({ beschwerden: { uebelkeit: bewertung('leicht') }, tageSeitErhoehung: 60 })).toEqual([1, null])
  })
  it('B4 greift ab "ziemlich"', () => {
    const mit = (b: string) => ergebnis({ beschwerden: { uebelkeit: bewertung('leicht', 'selten', b) } })
    expect(mit('mäßig')).toEqual([1, null])
    expect(mit('ziemlich')).toEqual([2, 'B4'])
    expect(mit('sehr')).toEqual([2, 'B4'])
  })
  it('Sodbrennen läuft über dieselben Regeln wie die anderen Beschwerden', () => {
    const mit = (schwere: string, mehr = {}) => ergebnis({ beschwerden: { sodbrennen: bewertung(schwere) }, ...mehr })
    expect(mit('mäßig')).toEqual([1, null])
    expect(mit('schwer')).toEqual([2, 'B1'])
    expect(mit('mäßig', { vorherige: { sodbrennen: bewertung('leicht') } })).toEqual([2, 'B2'])
    expect(mit('mäßig', { tageSeitErhoehung: 29 })).toEqual([2, 'B3'])
    expect(regelwerk.beschwerden.map((b) => b.id).slice(-3)).toEqual(['verstopfung', 'sodbrennen', 'bauchschmerzen'])
  })
  it('Regeln stehen in der Reihenfolge Stufe 3 vor Stufe 2', () => {
    expect(regelwerk.regeln.map((r) => r.id)).toEqual(['W1', 'W2', 'B1', 'B2', 'B3', 'B4'])
  })
})

describe('Ausgabe', () => {
  it('Stufe 3 zeigt keine Selbsthilfe-Hinweise', () => {
    expect(hinweiseFuer(3, { erbrechen: bewertung('schwer') })).toEqual([])
  })
  it('Stufe 1 und 2 zeigen Hinweise je Beschwerde und allgemeine Hinweise', () => {
    for (const stufe of [1, 2] as const)
      expect(hinweiseFuer(stufe, { uebelkeit: bewertung('leicht') }).map((h) => h.id)).toEqual(['uebelkeit', 'allgemein'])
  })
  it('zeigt zuerst höchstens drei Hinweise, von jeder Beschwerde mindestens einen', () => {
    const leicht = bewertung('leicht')
    const { erste, weitere } = hinweiseAufteilen(hinweiseFuer(1, { uebelkeit: leicht, durchfall: leicht, verstopfung: leicht }))
    expect(erste.map((h) => h.id)).toEqual(['uebelkeit', 'durchfall', 'verstopfung'])
    expect(erste.length + weitere.length).toBe(4 + 4 + 3 + 8)
    expect(hinweiseAufteilen(hinweiseFuer(1, { bauchschmerzen: leicht })).erste.map((h) => h.id)).toEqual(Array(3).fill('allgemein'))
  })
  it('spricht überall mit "du" an', () => {
    expect(JSON.stringify(regelwerk)).not.toMatch(/\b(Ihr|Ihre|Ihrer|Ihrem|Ihren|Ihnen|Haben Sie|\w+en Sie)\b/)
  })
  it('Jeder Hinweis hat eine Quelle', () => {
    for (const h of Object.values(regelwerk.hinweise)) for (const t of h.texte) expect([t.text, t.quelle]).not.toContain('')
    expect(regelwerk.texte.dosiserhoehung.quelle).not.toBe('')
  })
  it('hat je Gruppe die festgelegte Zahl an Hinweisen, keinen doppelt', () => {
    const anzahl = Object.fromEntries(Object.entries(regelwerk.hinweise).map(([id, h]) => [id, new Set(h.texte.map((t) => t.text)).size]))
    expect(anzahl).toEqual({ allgemein: 9, uebelkeit: 4, erbrechen: 3, durchfall: 5, verstopfung: 5, sodbrennen: 5, bauchschmerzen: 0 })
  })
  it('zeigt in keiner Kombination von Beschwerden Tipps, die sich widersprechen', () => {
    const HUNGER = 'Du musst dich nicht zum Essen zwingen. Iss nur, wenn du Hunger hast.'
    const STUNDEN = 'Starte morgens mit etwas Kleinem. Iss danach alle 3 bis 4 Stunden eine kleine Mahlzeit.'
    const mehr = ['Achte darauf, ausreichend Ballaststoffe zu essen.', 'Lass dir Zeit: Steigere Ballaststoffe langsam, zum Beispiel mit Trockenpflaumen.']
    const weniger = ['Schone deinen Darm und iss vorübergehend weniger Ballaststoffe.', 'Geh es in den ersten Tagen nach einer Erhöhung sanft an: Iss weniger Fettiges und weniger Ballaststoffreiches.']
    const paare = [[HUNGER, STUNDEN], ...mehr.flatMap((m) => weniger.map((w) => [m, w]))]
    const alle = Object.values(regelwerk.hinweise).flatMap((h) => h.texte.map((t) => t.text))
    // Ein Tippfehler im Regelwerk würde einen Widerspruch unbemerkt durchlassen
    for (const text of [...paare.flat(), ...regelwerk.widersprueche.flatMap((w) => w.ausblenden)]) expect(alle).toContain(text)
    const ids = regelwerk.beschwerden.map((b) => b.id)
    for (let n = 1; n < 2 ** ids.length; n++) {
      const gewaehlt = ids.filter((_, i) => n & (1 << i))
      const bloecke = hinweiseFuer(1, Object.fromEntries(gewaehlt.map((id) => [id, bewertung('leicht')])))
      const texte = bloecke.flatMap((b) => b.texte.map((t) => t.text))
      for (const [a, b] of paare) expect(texte.includes(a) && texte.includes(b), `${gewaehlt.join('+')}: ${a} / ${b}`).toBe(false)
      for (const b of bloecke) if (b.id !== 'bauchschmerzen') expect(b.texte.length).toBeGreaterThan(0)
    }
  })
  it('blendet einzeln eingetragen nichts von der Beschwerde aus', () => {
    for (const { id } of regelwerk.beschwerden) expect(hinweiseFuer(1, { [id]: bewertung('leicht') })[0].texte).toEqual(regelwerk.hinweise[id].texte)
  })
  it('Tirzepatid steht vor Semaglutid', () => {
    expect(regelwerk.wirkstoffe.map((w) => w.id)).toEqual(['tirzepatid', 'semaglutid'])
  })
})

describe('Datum', () => {
  it('berechnet die Tage seit der Erhöhung', () => {
    expect(tageZwischen('2026-12-25', '2026-12-25')).toBe(0)
    expect(tageZwischen('2026-12-20', '2026-12-25')).toBe(5)
    expect(tageZwischen('2026-12-25', '2027-01-05')).toBe(11)
    expect(tageZwischen('2028-02-28', '2028-03-01')).toBe(2)
  })
  it('bleibt bei der Zeitumstellung richtig', () => {
    expect(tageZwischen('2026-03-28', '2026-03-30')).toBe(2)
    expect(tageZwischen('2026-10-24', '2026-10-26')).toBe(2)
  })
  it('nutzt das Datum am Ort, auch kurz nach Mitternacht', () => {
    expect(heute(new Date(2026, 0, 5, 0, 10))).toBe('2026-01-05')
  })
  it('zeigt den Tag ausgeschrieben und wechselt die Woche am Montag', () => {
    expect(formatTag('2026-01-05')).toBe('Montag, 5. Januar')
    expect(wochennummer('2026-01-05')).toBe(wochennummer('2026-01-04') + 1)
    expect(wochennummer('2026-01-11')).toBe(wochennummer('2026-01-05'))
  })
  it('richtet den Wocheneintrag nach dem eingestellten Wochentag', () => {
    const sonntag = 0
    // 20.12. und 27.12.2026 sind Sonntage
    expect(wocheneintrag(null, sonntag, '2026-12-23').faellig).toBe(true)
    expect(wocheneintrag('2026-12-19', sonntag, '2026-12-20').faellig).toBe(true)
    expect(wocheneintrag('2026-12-20', sonntag, '2026-12-20')).toEqual({ faellig: false, naechster: '2026-12-27' })
    expect(wocheneintrag('2026-12-19', sonntag, '2026-12-26').faellig).toBe(true)
  })
  it('verschiebt den Rhythmus nicht durch zusätzliche Einträge', () => {
    for (const eintrag of ['2026-12-20', '2026-12-23', '2026-12-26']) {
      expect(wocheneintrag(eintrag, 0, '2026-12-26')).toEqual({ faellig: false, naechster: '2026-12-27' })
      expect(wocheneintrag(eintrag, 0, '2026-12-27').faellig).toBe(true)
    }
  })
})
