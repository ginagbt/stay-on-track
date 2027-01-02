import { jsPDF } from 'jspdf'
import type { BerichtInhalt } from './bericht'

// Maße in Millimetern, A4 hochkant
const RAND = 20
const BREITE = 210 - 2 * RAND
const UNTEN = 297 - 24
const SPALTE = RAND + 38
const TEXT = '#14212b'
const NEBEN = '#5b6b78'
const TUERKIS = '#0b8a8f'

const ZUSATZZEICHEN = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ'
const druckbar = (z: string) => (z >= ' ' && z <= '~') || (z >= '\u00a0' && z <= '\u00ff') || ZUSATZZEICHEN.includes(z)
/** Die Schrift der PDF kennt nur westeuropäische Zeichen. Andere Buchstaben verlieren ihr Beizeichen, der Rest wird zu „?“. */
export const fuerPdf = (text: string) =>
  [...text.normalize('NFC')].map((z) => (druckbar(z) ? z : ([...z.normalize('NFD')].find(druckbar) ?? '?'))).join('')

/** Erzeugt den Bericht vollständig auf dem Gerät, ohne Netz */
export function berichtPdf(inhalt: BerichtInhalt): jsPDF {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  pdf.setProperties({ title: inhalt.titel })
  pdf.setLanguage('de')
  let y = RAND

  const schrift = (groesse: number, fett = false, farbe = TEXT) => {
    pdf.setFont('helvetica', fett ? 'bold' : 'normal')
    pdf.setFontSize(groesse)
    pdf.setTextColor(farbe)
  }
  const zeilenhoehe = () => pdf.getFontSize() * 0.3528 * 1.4
  const umbrechen = (text: string, breite: number): string[] => pdf.splitTextToSize(text, breite)
  /** Beginnt eine neue Seite, wenn der nächste Block nicht mehr passt */
  const platz = (hoehe: number) => {
    if (y + hoehe <= UNTEN) return
    pdf.addPage()
    y = RAND
  }
  const absatz = (text: string) => {
    for (const zeile of umbrechen(text, BREITE)) {
      platz(zeilenhoehe())
      pdf.text(zeile, RAND, y, { baseline: 'top' })
      y += zeilenhoehe()
    }
  }
  const ueberschrift = (text: string) => {
    y += 7
    platz(30) // nicht allein am Seitenende
    schrift(13, true)
    absatz(text)
    y += 2
  }

  schrift(20, true)
  absatz(inhalt.titel)
  pdf.setDrawColor(TUERKIS)
  pdf.setLineWidth(0.8)
  pdf.line(RAND, y, RAND + 24, y)
  y += 4
  schrift(10, false, NEBEN)
  absatz(inhalt.erstellt)
  y += 6
  schrift(11)
  absatz(fuerPdf(inhalt.anrede))
  y += 2
  absatz(inhalt.einleitung)

  ueberschrift('Wirkstoff und Dosisstufen')
  schrift(11)
  inhalt.dosen.forEach(absatz)

  ueberschrift('Einträge')
  schrift(11)
  if (inhalt.eintraege.length === 0) absatz('Noch keine Einträge.')
  else {
    schrift(10, false, NEBEN)
    absatz('Beschwerden jeweils der letzten sieben Tage')
    y += 2
  }
  for (const e of inhalt.eintraege) {
    schrift(11, true)
    const breite = RAND + BREITE - SPALTE
    const kopf = umbrechen(e.stufe, breite)
    schrift(11)
    const rest = [...(e.abgeklaert ? [e.abgeklaert] : []), ...e.zeilen].flatMap((z) => umbrechen(fuerPdf(z), breite))
    const h = zeilenhoehe()
    schrift(9)
    const links = [e.tag, ...(e.nachgetragen ? umbrechen(e.nachgetragen, SPALTE - RAND - 4) : [])]
    const zeilen = Math.max(kopf.length + rest.length, 1 + links.length)
    // Ein Eintrag wird nicht über zwei Seiten geteilt
    platz(6 + zeilen * h)
    pdf.setDrawColor('#e3e9ee')
    pdf.setLineWidth(0.3)
    pdf.line(RAND, y, RAND + BREITE, y)
    y += 3
    schrift(11, true)
    pdf.text(e.datum, RAND, y, { baseline: 'top' })
    kopf.forEach((z, i) => pdf.text(z, SPALTE, y + i * h, { baseline: 'top' }))
    schrift(9, false, NEBEN)
    links.forEach((z, i) => pdf.text(z, RAND, y + (1 + i) * h, { baseline: 'top' }))
    schrift(11)
    rest.forEach((z, i) => pdf.text(z, SPALTE, y + (kopf.length + i) * h, { baseline: 'top' }))
    y += zeilen * h + 3
  }

  y += 5
  schrift(10)
  platz(umbrechen(inhalt.hinweis, BREITE).length * zeilenhoehe())
  absatz(inhalt.hinweis)

  y += 6
  schrift(11)
  platz(inhalt.gruss.length * zeilenhoehe()) // Gruß und Name bleiben zusammen
  inhalt.gruss.forEach((zeile) => absatz(fuerPdf(zeile)))

  const seiten = pdf.getNumberOfPages()
  schrift(9, false, NEBEN)
  for (let s = 1; s <= seiten; s++) {
    pdf.setPage(s)
    pdf.text(`Seite ${s} von ${seiten}`, RAND + BREITE, 297 - 14, { align: 'right' })
  }
  return pdf
}
