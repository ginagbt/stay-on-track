import { CalendarPlus } from 'lucide-react'
import { useState } from 'react'
import { dateiSpeichern } from '../logic/datei'
import { WOCHENTAGE } from '../logic/datum'
import { kalenderdatei } from '../logic/kalender'

/** Wochentag, Uhrzeit und Kalendertermin. Für Einrichtung und Einstellungen. */
export function ErinnerungFelder(props: { tag: number; setTag: (t: number) => void; zeit: string; setZeit: (z: string) => void }) {
  const [kalender, setKalender] = useState(false)
  const inKalender = () => {
    dateiSpeichern(new File([kalenderdatei(props.tag, props.zeit || '18:00')], 'wocheneintrag.ics', { type: 'text/calendar' }))
    setKalender(true)
  }
  return (
    <>
      <div className="nebeneinander">
        <label className="feld">
          Wochentag
          <select value={props.tag} onChange={(x) => props.setTag(Number(x.target.value))}>
            {[1, 2, 3, 4, 5, 6, 0].map((t) => (
              <option key={t} value={t}>
                {WOCHENTAGE[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="feld">
          Uhrzeit
          <input type="time" value={props.zeit} onChange={(x) => props.setZeit(x.target.value)} />
        </label>
      </div>
      <button type="button" onClick={inKalender}>
        <CalendarPlus aria-hidden="true" />
        Kalendertermin hinzufügen
      </button>
      <p className="neben" role="status">
        {kalender
          ? 'Öffne die Datei und bestätige den Termin. Falls schon ein älterer Termin im Kalender steht, kannst du ihn dort löschen.'
          : 'Dein Handykalender erinnert dich dann jede Woche. Der Termin heißt neutral „Wocheneintrag“.'}
      </p>
    </>
  )
}
