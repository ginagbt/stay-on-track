import { useState, type FormEvent } from 'react'
import { gehe } from '../App'
import { Auswahl, Titel } from '../components/Bausteine'
import { heute, WOCHENTAGE } from '../logic/datum'
import { pruefeLink, pruefeTelefon } from '../logic/kontakt'
import { formatMg, regelwerk, wirkstoffVon } from '../logic/regelwerk'
import type { AppDaten, WirkstoffId } from '../logic/typen'

interface Props {
  daten: AppDaten | null
  sichern: (daten: AppDaten) => boolean
  loeschen?: () => void
}

export function Einrichtung({ daten, sichern, loeschen }: Props) {
  const dosis = daten?.dosen.at(-1)
  const vorigeDosis = daten?.dosen.at(-2)
  const e = daten?.einstellungen
  const [wirkstoff, setWirkstoff] = useState<WirkstoffId | undefined>(dosis?.wirkstoff)
  const [mg, setMg] = useState<number | undefined>(dosis?.mg)
  const [datum, setDatum] = useState(dosis?.datum ?? '')
  const [telefon, setTelefon] = useState(e?.praxisTelefon ?? '')
  const [portal, setPortal] = useState(e?.terminportal ?? '')
  const [video, setVideo] = useState(e?.videosprechstunde ?? '')
  const [tag, setTag] = useState(e?.erinnerungTag ?? 0)
  const [zeit, setZeit] = useState(e?.erinnerungZeit ?? '18:00')
  const [meldung, setMeldung] = useState<{ fehler: boolean; text: string } | null>(null)

  const absenden = (ereignis: FormEvent) => {
    ereignis.preventDefault()
    const fehler = (text: string) => setMeldung({ fehler: true, text })
    const praxisTelefon = pruefeTelefon(telefon)
    const terminportal = pruefeLink(portal)
    const videosprechstunde = pruefeLink(video)
    if (!wirkstoff) return fehler('Bitte wählen Sie Ihren Wirkstoff aus.')
    if (mg === undefined) return fehler('Bitte wählen Sie Ihre Dosisstufe aus.')
    if (!datum) return fehler('Bitte geben Sie das Datum der letzten Dosiserhöhung an.')
    if (datum > heute()) return fehler('Das Datum darf nicht in der Zukunft liegen.')
    if (vorigeDosis && datum <= vorigeDosis.datum) return fehler('Das Datum muss nach der vorherigen Dosiserhöhung liegen.')
    if (praxisTelefon === null) return fehler('Bitte prüfen Sie die Telefonnummer.')
    if (terminportal === null) return fehler('Bitte prüfen Sie den Link zum Terminportal.')
    if (videosprechstunde === null) return fehler('Bitte prüfen Sie den Link zur Videosprechstunde.')
    const gespeichert = sichern({
      schema: 1,
      einstellungen: { praxisTelefon, terminportal, videosprechstunde, erinnerungTag: tag, erinnerungZeit: zeit || '18:00' },
      dosen: [...(daten?.dosen.slice(0, -1) ?? []), { wirkstoff, mg, datum }],
      eintraege: daten?.eintraege ?? [],
    })
    if (!gespeichert) return
    if (daten) setMeldung({ fehler: false, text: 'Gespeichert.' })
    else gehe('heute', true)
  }

  return (
    <form onSubmit={absenden} onChange={() => setMeldung(null)} noValidate>
      <Titel>{daten ? 'Einstellungen' : 'Willkommen'}</Titel>
      {!daten && <p>Mit dieser App halten Sie Magen-Darm-Beschwerden während Ihrer Therapie fest. Zuerst brauchen wir ein paar Angaben.</p>}
      <p className="hinweis">{regelwerk.texte.keineBeratung}</p>

      <section className="karte">
        <h2>Ihre Therapie</h2>
        {daten && <p className="klein">Hier berichtigen Sie Ihre aktuelle Angabe. Eine neue Erhöhung tragen Sie unter „Heute“ ein.</p>}
        <Auswahl
          frage="Wirkstoff"
          name="wirkstoff"
          optionen={regelwerk.wirkstoffe.map((w) => ({ wert: w.id, text: w.name }))}
          wert={wirkstoff}
          onChange={(w) => {
            setWirkstoff(w)
            if (w !== wirkstoff) setMg(undefined)
          }}
        />
        {wirkstoff && (
          <Auswahl
            kompakt
            frage="Aktuelle Dosisstufe"
            name="dosis"
            optionen={wirkstoffVon(wirkstoff).dosisstufenMg.map((m) => ({ wert: m, text: formatMg(m) }))}
            wert={mg}
            onChange={setMg}
          />
        )}
        <label className="feld">
          Datum der letzten Dosiserhöhung
          <span className="klein">Falls es noch keine Erhöhung gab: der Beginn der Therapie</span>
          <input type="date" value={datum} max={heute()} onChange={(x) => setDatum(x.target.value)} />
        </label>
      </section>

      <section className="karte">
        <h2>Ihre Praxis (freiwillig)</h2>
        <label className="feld">
          Telefonnummer
          <input type="tel" value={telefon} onChange={(x) => setTelefon(x.target.value)} />
        </label>
        <label className="feld">
          Link zum Terminportal
          <input type="url" value={portal} onChange={(x) => setPortal(x.target.value)} />
        </label>
        <label className="feld">
          Link zur Videosprechstunde
          <input type="url" value={video} onChange={(x) => setVideo(x.target.value)} />
        </label>
      </section>

      <section className="karte">
        <h2>Wöchentliche Eingabe</h2>
        <label className="feld">
          Wochentag
          <select value={tag} onChange={(x) => setTag(Number(x.target.value))}>
            {[1, 2, 3, 4, 5, 6, 0].map((t) => (
              <option key={t} value={t}>
                {WOCHENTAGE[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="feld">
          Uhrzeit
          <input type="time" value={zeit} onChange={(x) => setZeit(x.target.value)} />
        </label>
        <p className="klein">Die App zeigt den Termin unter „Heute“ an. Sie sendet noch keine Benachrichtigung.</p>
      </section>

      {meldung && (
        <p className={meldung.fehler ? 'fehler' : 'erfolg'} role="alert">
          {meldung.text}
        </p>
      )}
      <button className="haupt">{daten ? 'Speichern' : 'Los geht’s'}</button>

      {loeschen && (
        <section className="karte">
          <h2>Ihre Daten</h2>
          <p>Alle Angaben liegen nur auf diesem Gerät.</p>
          <button type="button" className="gefahr" onClick={loeschen}>
            Alle Daten löschen
          </button>
        </section>
      )}
    </form>
  )
}
