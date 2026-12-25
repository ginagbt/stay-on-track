import { CalendarDays, ExternalLink, Video } from 'lucide-react'
import { gehoertZu } from '../logic/kontakt'
import { regelwerk } from '../logic/regelwerk'

/** Der eigene Link der Praxis hat Vorrang. Ohne ihn führt der Knopf zum Beispielanbieter. */
export function AnbieterKnopf({ art, eigenerLink }: { art: 'terminportal' | 'videosprechstunde'; eigenerLink: string }) {
  const anbieter = regelwerk.anbieter[art]
  const extern = { href: eigenerLink || anbieter.url, target: '_blank', rel: 'noopener noreferrer' }
  if (eigenerLink && !gehoertZu(eigenerLink, anbieter.domain)) {
    const Icon = art === 'terminportal' ? CalendarDays : Video
    return (
      <a className="knopf" {...extern}>
        <Icon aria-hidden="true" />
        {art === 'terminportal' ? 'Terminportal öffnen' : 'Videosprechstunde öffnen'}
      </a>
    )
  }
  return (
    <a className="knopf anbieter" {...extern}>
      {art === 'terminportal' ? <CalendarDays aria-hidden="true" /> : <Video aria-hidden="true" />}
      <span>
        {eigenerLink ? anbieter.textEigen : anbieter.textSuche}
        <small>{anbieter.name}</small>
      </span>
      <ExternalLink className="extern" aria-hidden="true" />
    </a>
  )
}

export function AnbieterHinweis() {
  return (
    <p className="neben">
      {regelwerk.texte.extern} {regelwerk.texte.beispielanbieter}
    </p>
  )
}
