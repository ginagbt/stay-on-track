import { regelwerk, skalenwert, type Bedingung, type Hinweisgruppe, type Regel, type TextMitQuelle } from './regelwerk'
import type { BeschwerdeId, Beschwerden, Stufe, Warnzeichen } from './typen'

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

/** Selbsthilfe-Hinweise zu einem Ergebnis. Bei Stufe 3 immer leer. */
export function hinweiseFuer(stufe: Stufe, beschwerden: Beschwerden): HinweisBlock[] {
  const ids = regelwerk.beschwerden.map((b) => b.id).filter((id) => beschwerden[id])
  if (!regelwerk.stufen[stufe].hinweiseZeigen || ids.length === 0) return []
  return [...ids, 'allgemein' as const].map((id) => ({ id, ...regelwerk.hinweise[id] }))
}

export interface EinzelHinweis extends TextMitQuelle {
  id: HinweisBlock['id']
}

/**
 * Teilt die Hinweise in die ersten drei und den Rest. Reihum aus jeder Beschwerde,
 * damit keine untergeht. Allgemeine Hinweise kommen zuletzt.
 */
export function hinweiseAufteilen(bloecke: HinweisBlock[], anzahl = 3) {
  const einzeln = (b: HinweisBlock) => b.texte.map((t): EinzelHinweis => ({ id: b.id, ...t }))
  const eigene = bloecke.filter((b) => b.id !== 'allgemein').map(einzeln)
  const reihum: EinzelHinweis[] = []
  for (let i = 0; eigene.some((l) => i < l.length); i++) for (const l of eigene) if (l[i]) reihum.push(l[i])
  const alle = [...reihum, ...bloecke.filter((b) => b.id === 'allgemein').flatMap(einzeln)]
  return { erste: alle.slice(0, anzahl), weitere: alle.slice(anzahl) }
}
