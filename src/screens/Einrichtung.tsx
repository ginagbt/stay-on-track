import { CalendarPlus, Info, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { gehe } from '../App'
import { AppSymbol, Auswahl, Titel } from '../components/Bausteine'
import { heute, WOCHENTAGE } from '../logic/datum'
import { dateiSpeichern } from '../logic/datei'
import { kalenderdatei } from '../logic/kalender'
import { buchungswahl, pruefeLink, pruefeTelefon, type Buchungsart } from '../logic/kontakt'
import { formatMg, regelwerk, wirkstoffVon } from '../logic/regelwerk'
import { gibtUnlesbareDaten } from '../logic/speicher'
import type { AppDaten, Buchungswahl, Darstellung, WirkstoffId } from '../logic/typen'

const DARSTELLUNGEN: { wert: Darstellung; text: string }[] = [
  { wert: 'auto', text: 'Wie Handy' },
  { wert: 'hell', text: 'Hell' },
  { wert: 'dunkel', text: 'Dunkel' },
]

interface Props {
  daten: AppDaten | null
  sichern: (daten: AppDaten) => boolean
  loeschen?: () => void
  /** Springt direkt zum Feld für die Praxisnummer */
  zumTelefon?: boolean
}

function Buchung(props: { art: Buchungsart; frage: string; wahl: Buchungswahl; setWahl: (w: Buchungswahl) => void; link: string; setLink: (l: string) => void }) {
  const { art, wahl } = props
  return (
    <>
      <Auswahl
        frage={props.frage}
        name={art}
        optionen={[
          { wert: 'anbieter', text: regelwerk.anbieter[art].name },
          { wert: 'eigen', text: 'Eigenen Link eingeben' },
          { wert: 'aus', text: 'Nicht anzeigen' },
        ]}
        wert={wahl}
        onChange={props.setWahl}
      />
      {wahl === 'anbieter' && <p className="neben">{regelwerk.texte.anbieterWahl}</p>}
      {wahl === 'eigen' && (
        <label className="feld">
          Link deiner Praxis ({props.frage})
          <input type="url" value={props.link} onChange={(x) => props.setLink(x.target.value)} />
        </label>
      )}
    </>
  )
}

export function Einrichtung({ daten, sichern, loeschen, zumTelefon }: Props) {
  const dosis = daten?.dosen.at(-1)
  const vorigeDosis = daten?.dosen.at(-2)
  const e = daten?.einstellungen
  const [vorname, setVorname] = useState(e?.vorname ?? '')
  const [wirkstoff, setWirkstoff] = useState<WirkstoffId | undefined>(dosis?.wirkstoff)
  const [mg, setMg] = useState<number | undefined>(dosis?.mg)
  const [datum, setDatum] = useState(dosis?.datum ?? '')
  const [telefon, setTelefon] = useState(e?.praxisTelefon ?? '')
  const [portal, setPortal] = useState(e?.terminportal ?? '')
  const [video, setVideo] = useState(e?.videosprechstunde ?? '')
  const [portalWahl, setPortalWahl] = useState<Buchungswahl>(e ? buchungswahl(e, 'terminportal') : 'anbieter')
  const [videoWahl, setVideoWahl] = useState<Buchungswahl>(e ? buchungswahl(e, 'videosprechstunde') : 'anbieter')
  const [tag, setTag] = useState(e?.erinnerungTag ?? 0)
  const [zeit, setZeit] = useState(e?.erinnerungZeit ?? '18:00')
  const [kalender, setKalender] = useState(false)
  const [meldung, setMeldung] = useState<{ fehler: boolean; text: string } | null>(null)

  const telefonFeld = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!zumTelefon) return
    telefonFeld.current?.scrollIntoView({ block: 'center' })
    telefonFeld.current?.focus({ preventScroll: true })
  }, [zumTelefon])

  const absenden = (ereignis: FormEvent) => {
    ereignis.preventDefault()
    const fehler = (text: string) => setMeldung({ fehler: true, text })
    const praxisTelefon = pruefeTelefon(telefon)
    // Ein Link zählt nur, wenn er auch ausgewählt ist
    const terminportal = portalWahl === 'eigen' ? pruefeLink(portal) || null : (pruefeLink(portal) ?? '')
    const videosprechstunde = videoWahl === 'eigen' ? pruefeLink(video) || null : (pruefeLink(video) ?? '')
    if (!wirkstoff) return fehler('Bitte wähle deinen Wirkstoff aus.')
    if (mg === undefined) return fehler('Bitte wähle deine Dosisstufe aus.')
    if (!datum) return fehler('Bitte gib das Datum deiner letzten Dosiserhöhung an.')
    if (datum > heute()) return fehler('Bitte gib ein Datum an, das nicht in der Zukunft liegt.')
    if (vorigeDosis && datum <= vorigeDosis.datum) return fehler('Das Datum muss nach der vorherigen Dosiserhöhung liegen.')
    if (praxisTelefon === null) return fehler('Bitte schau noch einmal auf die Telefonnummer.')
    if (terminportal === null) return fehler('Bitte schau noch einmal auf den Link zur Terminbuchung.')
    if (videosprechstunde === null) return fehler('Bitte schau noch einmal auf den Link zur Videosprechstunde.')
    const gespeichert = sichern({
      schema: 1,
      einstellungen: {
        ...e,
        vorname: vorname.trim(),
        praxisTelefon,
        terminportal,
        videosprechstunde,
        terminportalWahl: portalWahl,
        videosprechstundeWahl: videoWahl,
        erinnerungTag: tag,
        erinnerungZeit: zeit || '18:00',
      },
      dosen: [...(daten?.dosen.slice(0, -1) ?? []), { wirkstoff, mg, datum }],
      eintraege: daten?.eintraege ?? [],
    })
    if (!gespeichert) return
    if (daten) setMeldung({ fehler: false, text: 'Gespeichert.' })
    else gehe('heute', true)
  }

  const inKalender = () => {
    dateiSpeichern(new File([kalenderdatei(tag, zeit || '18:00')], 'wocheneingabe.ics', { type: 'text/calendar' }))
    setKalender(true)
  }

  return (
    <>
      <form onSubmit={absenden} onChange={() => setMeldung(null)} noValidate>
        {!daten && <AppSymbol />}
        <Titel>{daten ? 'Einstellungen' : 'Willkommen bei Stay on Track'}</Titel>
        {!daten && <p>Schön, dass du da bist. Hier hältst du Magen-Darm-Beschwerden während deiner Therapie fest. Ein paar Angaben, dann geht es los.</p>}
        {!daten && gibtUnlesbareDaten() && (
          <p className="fehler">Deine bisherigen Daten ließen sich nicht lesen. Eine Kopie bleibt auf diesem Gerät, bis du alle Daten löschst.</p>
        )}
        <p className="hinweis">
          <Info aria-hidden="true" />
          {regelwerk.texte.keineBeratung}
        </p>

        <section className="karte">
          <label className="feld">
            Wie dürfen wir dich nennen?
            <span className="neben">Freiwillig, bleibt auf diesem Gerät</span>
            <input value={vorname} maxLength={30} autoComplete="given-name" onChange={(x) => setVorname(x.target.value)} />
          </label>
        </section>

        <section className="karte">
          <h2>Deine Therapie</h2>
          {daten && <p className="neben">Hier berichtigst du deine aktuelle Angabe. Eine neue Erhöhung trägst du unter „Heute“ ein.</p>}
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
            <span className="neben">Noch keine Erhöhung? Dann der Beginn deiner Therapie.</span>
            <input type="date" value={datum} max={heute()} onChange={(x) => setDatum(x.target.value)} />
          </label>
          {!daten && datum && <p className="hinweis">{regelwerk.texte.dosiserhoehung}</p>}
        </section>

        <section className="karte">
          <h2>Deine Praxis (freiwillig)</h2>
          <label className="feld">
            Telefonnummer
            <input ref={telefonFeld} type="tel" value={telefon} onChange={(x) => setTelefon(x.target.value)} />
          </label>
          <Buchung art="terminportal" frage="Terminbuchung" wahl={portalWahl} setWahl={setPortalWahl} link={portal} setLink={setPortal} />
          <Buchung art="videosprechstunde" frage="Videosprechstunde" wahl={videoWahl} setWahl={setVideoWahl} link={video} setLink={setVideo} />
        </section>

        <section className="karte">
          <h2>Dein Wocheneintrag</h2>
          <div className="nebeneinander">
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
          </div>
          <button type="button" onClick={inKalender}>
            <CalendarPlus aria-hidden="true" />
            In den Kalender übernehmen
          </button>
          <p className="neben" role="status">
            {kalender
              ? 'Öffne die Datei und bestätige den Termin. Falls schon ein älterer Termin im Kalender steht, kannst du ihn dort löschen.'
              : 'Dein Handykalender erinnert dich dann jede Woche. Der Termin heißt neutral „Wocheneingabe“.'}
          </p>
        </section>

        {meldung && (
          <p className={meldung.fehler ? 'fehler' : 'erfolg'} role="alert">
            {meldung.text}
          </p>
        )}
        <button className="haupt">{daten ? 'Speichern' : 'Los geht’s'}</button>
      </form>

      {daten && (
        <section className="karte">
          <h2>Darstellung</h2>
          <Auswahl
            kompakt
            frage="Farben"
            name="darstellung"
            optionen={DARSTELLUNGEN}
            wert={daten.einstellungen.darstellung ?? 'auto'}
            onChange={(darstellung) => sichern({ ...daten, einstellungen: { ...daten.einstellungen, darstellung } })}
          />
        </section>
      )}
      {loeschen && (
        <section className="karte">
          <h2>Deine Daten</h2>
          <p>Alle Angaben liegen nur auf diesem Gerät.</p>
          <button type="button" className="gefahr" onClick={loeschen}>
            <Trash2 aria-hidden="true" />
            Alle Daten löschen
          </button>
        </section>
      )}
    </>
  )
}
