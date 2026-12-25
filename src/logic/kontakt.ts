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

/** Erlaubt übliche Schreibweisen wie 0221 / 123-45. null = ungültig */
export function pruefeTelefon(eingabe: string): string | null {
  const text = eingabe.trim()
  if (!text) return ''
  return /^\+?[\d\s()/.-]+$/.test(text) && text.replace(/\D/g, '').length >= 3 ? text : null
}

export const telLink = (nummer: string) => `tel:${nummer.replace('(0)', '').replace(/[^\d+]/g, '')}`
