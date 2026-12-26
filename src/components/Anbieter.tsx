import { CalendarDays, ExternalLink, Video } from 'lucide-react'
import { buchungsweg, gehoertZu, type Buchungsart } from '../logic/kontakt'
import { regelwerk } from '../logic/regelwerk'
import type { Einstellungen } from '../logic/typen'

const ICONS = { terminportal: CalendarDays, videosprechstunde: Video }

/** Nur ein Link: Erst beim Antippen öffnet sich die fremde Seite im Browser. */
export function AnbieterKnopf({ art, e }: { art: Buchungsart; e: Einstellungen }) {
  const weg = buchungsweg(e, art)
  if (!weg) return null
  const anbieter = regelwerk.anbieter[art]
  const extern = { href: weg.url, target: '_blank', rel: 'noopener noreferrer' }
  const Icon = ICONS[art]
  if (weg.eigen && !gehoertZu(weg.url, anbieter.domain))
    return (
      <a className="knopf" {...extern}>
        <Icon aria-hidden="true" />
        {art === 'terminportal' ? 'Terminportal öffnen' : 'Videosprechstunde öffnen'}
      </a>
    )
  return (
    <a className="knopf anbieter" {...extern}>
      <Icon aria-hidden="true" />
      <span>
        {weg.eigen ? anbieter.textEigen : anbieter.textSuche}
        <small>{anbieter.name}</small>
      </span>
      <ExternalLink className="extern" aria-hidden="true" />
    </a>
  )
}

export function AnbieterHinweis({ e }: { e: Einstellungen }) {
  const wege = [buchungsweg(e, 'terminportal'), buchungsweg(e, 'videosprechstunde')].filter((w) => w !== null)
  if (wege.length === 0) return null
  return (
    <p className="neben">
      {regelwerk.texte.extern} {wege.some((w) => !w.eigen) && regelwerk.texte.beispielanbieter}
    </p>
  )
}
