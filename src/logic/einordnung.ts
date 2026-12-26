import { regelwerk, skalenwert, type Bedingung, type Hinweisgruppe, type Regel, type TextMitQuelle } from './regelwerk'
import type { BeschwerdeId, Beschwerden, Eintrag, Stufe, Warnzeichen } from './typen'

export interface Eingabe {
  beschwerden: Beschwerden
  warnzeichen: Warnzeichen
  tageSeitErhoehung: number
  /** Beschwerden des direkt vorherigen Eintrags, falls vorhanden */
  vorherige?: Beschwerden
}

function trifftZu(b: Bedingung, e: Eingabe): boolean {
  const werte = Object.values(e.beschwerden)
  switch (b.art) {
    case 'warnzeichen':
      return e.warnzeichen[b.warnzeichen]
    case 'schwereAb': {
      const grenze = skalenwert('schwere', b.schwere)
      return werte.some((w) => w.schwere >= grenze)
    }
    case 'schwereZunahme':
      // Nur Beschwerden vergleichen, die in beiden Einträgen vorkommen
      return (Object.keys(e.beschwerden) as BeschwerdeId[]).some((id) => {
        const vorher = e.vorherige?.[id]
        return vorher !== undefined && e.beschwerden[id]!.schwere > vorher.schwere
      })
    case 'schwereAbNachTagen': {
      const grenze = skalenwert('schwere', b.schwere)
      return e.tageSeitErhoehung > b.mehrAlsTage && werte.some((w) => w.schwere >= grenze)
    }
    case 'beeintraechtigungAb': {
      const grenze = skalenwert('beeintraechtigung', b.beeintraechtigung)
      return werte.some((w) => w.beeintraechtigung >= grenze)
    }
    default:
      throw new Error(`Unbekannte Bedingung im Regelwerk: ${JSON.stringify(b)}`)
  }
}

/** Prüft die Regeln von oben nach unten. Die erste zutreffende bestimmt die Stufe. */
export function einordnen(e: Eingabe): { stufe: Stufe; regel: Regel | null } {
  const regel = regelwerk.regeln.find((r) => trifftZu(r.bedingung, e)) ?? null
  return { stufe: regel?.stufe ?? 1, regel }
}

export interface HinweisBlock extends Hinweisgruppe {
  id: 'allgemein' | BeschwerdeId
}

/** Selbsthilfe-Hinweise zu einem Ergebnis, ohne solche, die sich widersprechen. Bei Stufe 3 immer leer. */
export function hinweiseFuer(stufe: Stufe, beschwerden: Beschwerden): HinweisBlock[] {
  const ids = regelwerk.beschwerden.map((b) => b.id).filter((id) => beschwerden[id])
  if (!regelwerk.stufen[stufe].hinweiseZeigen || ids.length === 0) return []
  const ausgeblendet = regelwerk.widersprueche.filter((w) => w.beschwerden.every((id) => ids.includes(id))).flatMap((w) => w.ausblenden)
  return [...ids, 'allgemein' as const].map((id) => {
    const gruppe = regelwerk.hinweise[id]
    return { id, ...gruppe, texte: gruppe.texte.filter((t) => !ausgeblendet.includes(t.text)) }
  })
}

export interface EinzelHinweis extends TextMitQuelle {
  id: HinweisBlock['id']
}

/** Nimmt abwechselnd aus jeder Gruppe einen Hinweis */
function reihum(bloecke: HinweisBlock[]): EinzelHinweis[] {
  const listen = bloecke.map((b) => b.texte.map((t): EinzelHinweis => ({ id: b.id, ...t })))
  const alle: EinzelHinweis[] = []
  for (let i = 0; listen.some((l) => i < l.length); i++) for (const l of listen) if (l[i]) alle.push(l[i])
  return alle
}

/**
 * Teilt die Hinweise in die ersten drei und den Rest. Reihum aus jeder Beschwerde,
 * damit keine untergeht. Allgemeine Hinweise kommen zuletzt.
 */
export function hinweiseAufteilen(bloecke: HinweisBlock[], anzahl = 3) {
  const alle = [...reihum(bloecke.filter((b) => b.id !== 'allgemein')), ...reihum(bloecke.filter((b) => b.id === 'allgemein'))]
  return { erste: alle.slice(0, anzahl), weitere: alle.slice(anzahl) }
}

/**
 * Tipp für den Startbildschirm, wechselt jede Woche. Nach Beschwerden mit Stufe 1 oder 2 passend dazu,
 * sonst allgemein. Solange die Warnkarte nach Stufe 3 offen ist, gibt es keinen Tipp.
 */
export function tippFuerDich(letzter: Eintrag | undefined, woche: number): EinzelHinweis | null {
  if (letzter?.stufe === 3 && !letzter.abgeklaertAm) return null
  const eigene = letzter ? reihum(hinweiseFuer(letzter.stufe, letzter.beschwerden).filter((b) => b.id !== 'allgemein')) : []
  const auswahl = eigene.length > 0 ? eigene : reihum([{ id: 'allgemein', ...regelwerk.hinweise.allgemein }])
  return auswahl[woche % auswahl.length]
}
