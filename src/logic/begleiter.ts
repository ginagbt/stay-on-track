// Merkt sich nur, solange die App offen ist, was die Begleitfigur auf dem Startbildschirm als Nächstes zeigt.
// Bewusst ohne Angaben zum Eintrag: Die Figur reagiert auf jeden Eintrag gleich.
let begruesst = false
let eintragOffen = false

export const meldeEintrag = () => {
  eintragOffen = true
}
export const naechsterAuftritt = () => (eintragOffen ? 'eintrag' : begruesst ? null : 'gruss')
export const auftrittGezeigt = () => {
  begruesst = true
  eintragOffen = false
}
