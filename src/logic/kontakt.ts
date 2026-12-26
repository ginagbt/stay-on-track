import { regelwerk } from './regelwerk'
import type { Buchungswahl, Einstellungen } from './typen'

export type Buchungsart = 'terminportal' | 'videosprechstunde'

/** Ergänzt https:// und lässt nur echte Web-Adressen zu. null = ungültig */
export function pruefeLink(eingabe: string): string | null {
  const text = eingabe.trim()
  if (!text) return ''
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`)
    return ['https:', 'http:'].includes(url.protocol) && url.hostname.includes('.') ? url.href : null
  } catch {
    return null
  }
}

/** Prüft, ob ein Link wirklich zu dieser Domain gehört, z. B. www.doctolib.de zu doctolib.de */
export function gehoertZu(link: string, domain: string): boolean {
  try {
    const host = new URL(link).hostname
    return host === domain || host.endsWith(`.${domain}`)
  } catch {
    return false
  }
}

/** Erlaubt übliche Schreibweisen wie 0221 / 123-45. null = ungültig */
export function pruefeTelefon(eingabe: string): string | null {
  const text = eingabe.trim()
  if (!text) return ''
  return /^\+?[\d\s()/.-]+$/.test(text) && text.replace(/\D/g, '').length >= 3 ? text : null
}

export const telLink = (nummer: string) => `tel:${nummer.replace('(0)', '').replace(/[^\d+]/g, '')}`

/** Ältere Daten kennen die Auswahl noch nicht: Ein hinterlegter Link gilt dann als eigener Link */
export const buchungswahl = (e: Einstellungen, art: Buchungsart): Buchungswahl => e[`${art}Wahl`] ?? (e[art] ? 'eigen' : 'anbieter')

/** Wohin der Buchungsknopf führt. null = kein Knopf */
export function buchungsweg(e: Einstellungen, art: Buchungsart): { url: string; eigen: boolean } | null {
  const wahl = buchungswahl(e, art)
  if (wahl === 'aus' || (wahl === 'eigen' && !e[art])) return null
  return wahl === 'eigen' ? { url: e[art], eigen: true } : { url: regelwerk.anbieter[art].url, eigen: false }
}
