import { describe, expect, it } from 'vitest'
import { berichtDateiname, berichtInhalt } from './bericht'
import { mitSonstiges } from './eintrag'
import { berichtPdf, fuerPdf } from './pdf'
import type { AppDaten, Eintrag } from './typen'

const dosis = { wirkstoff: 'tirzepatid', mg: 5, datum: '2026-12-01' } as const
const eintrag: Eintrag = {
  id: 'a',
  datum: '2026-12-20',
  beschwerden: { erbrechen: { haeufigkeit: 3, schwere: 3, beeintraechtigung: 1 } },
  warnzeichen: { W1: true, W2: false },
  dosis,
  tageSeitErhoehung: 19,
  stufe: 3,
  regel: 'W1',
  abgeklaertAm: '2026-12-21',
}
const daten: AppDaten = {
  schema: 1,
  einstellungen: { vorname: 'Alex', praxisTelefon: '', terminportal: '', videosprechstunde: '', erinnerungTag: 0, erinnerungZeit: '18:00' },
  dosen: [{ wirkstoff: 'tirzepatid', mg: 2.5, datum: '2026-11-03' }, dosis],
  eintraege: [eintrag],
}
const erzeuge = (d: AppDaten) => berichtPdf(berichtInhalt(d, '2026-12-26'))
/** Liest den Text aus der fertigen PDF-Datei zurück */
const textAus = (d: AppDaten) =>
  [...erzeuge(d).output().matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map((t) => t[1].replace(/\\(.)/g, '$1')).join(' ')

describe('Bericht als PDF', () => {
  it('erzeugt eine PDF-Datei in A4', () => {
    const pdf = erzeuge(daten)
    expect(pdf.output().startsWith('%PDF-')).toBe(true)
    expect(Math.round(pdf.internal.pageSize.getWidth())).toBe(210)
    expect(Math.round(pdf.internal.pageSize.getHeight())).toBe(297)
  })
  it('enthält Dosisstufen, Eintrag, Warnzeichen, Abklärung und Hinweis', () => {
    const text = textAus(daten)
    for (const teil of [
      'Stay on Track',
      'Erstellt am 26.12.2026',
      'Tirzepatid 2,5 mg, seit 03.11.2026',
      'Tirzepatid 5 mg, seit 01.12.2026',
      '20.12.2026',
      'Tag 19 nach Erhöhung',
      'Stufe 3: Abklären lassen (Regel W1)',
      'ärztlich abgeklärt am 21.12.2026',
      'Erbrechen: Häufigkeit häufig, Schwere schwer, Beeinträchtigung ein wenig',
      'Mit Ja beantwortet: Hast du anhaltendes oder ungewöhnlich starkes Erbrechen',
      'Die Stufen beruhen auf eigenen Angaben. Sie sind keine Diagnose und keine Empfehlung zur Dosis.',
    ])
      expect(text).toContain(teil)
    expect(text).not.toContain('Alex')
  })
  it('verteilt viele Einträge auf mehrere Seiten, keiner fehlt', () => {
    const viele = Array.from({ length: 40 }, (_, i) => ({ ...eintrag, id: String(i), tageSeitErhoehung: 100 + i }))
    const lang = { ...daten, eintraege: viele }
    const text = textAus(lang)
    expect(erzeuge(lang).getNumberOfPages()).toBeGreaterThan(1)
    for (const e of viele) expect(text).toContain(`Tag ${e.tageSeitErhoehung} nach Erhöhung`)
  })
  it('enthält auch Sodbrennen oder Aufstoßen', () => {
    const mit = { ...eintrag, beschwerden: { sodbrennen: { haeufigkeit: 1, schwere: 1, beeintraechtigung: 1 } } }
    expect(textAus({ ...daten, eintraege: [mit] })).toContain('Sodbrennen oder Aufstoßen: Häufigkeit selten, Schwere leicht')
  })
  it('enthält die Notiz „Sonstiges“, auch mit fremden Zeichen', () => {
    expect(textAus({ ...daten, eintraege: [mitSonstiges(eintrag, 'Kopfschmerzen am Abend')] })).toContain('Sonstiges: Kopfschmerzen am Abend')
    expect(textAus(daten)).not.toContain('Sonstiges')
    expect(fuerPdf('Müde – „ş“ Łódź 😀')).toBe('Müde – „s“ ?ódz ?')
  })
  it('funktioniert auch ohne Einträge', () => {
    expect(textAus({ ...daten, eintraege: [] })).toContain('Noch keine Einträge.')
  })
  it('benennt die Datei nach dem Datum', () => {
    expect(berichtDateiname('pdf', '2026-12-26')).toBe('Stay-on-Track-Bericht-2026-12-26.pdf')
  })
})
