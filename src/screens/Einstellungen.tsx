import { FlaskConical, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { version } from '../../package.json'
import { Aufklappen, Auswahl, Titel } from '../components/Bausteine'
import { BeispielRueckfrage } from '../components/BeispielRueckfrage'
import { ErinnerungFelder } from '../components/Erinnerung'
import { LogoMitSchriftzug } from '../components/Logo'
import { Rueckfrage } from '../components/Rueckfrage'
import { heute } from '../logic/datum'
import { mitDosen } from '../logic/eintrag'
import { buchungswahl, pruefeLink, pruefeTelefon, type Buchungsart } from '../logic/kontakt'
import { beschwerdeName, formatMg, regelQuelle, regelwerk, wirkstoffVon } from '../logic/regelwerk'
import type { AppDaten, BeschwerdeId, Buchungswahl, Darstellung, WirkstoffId } from '../logic/typen'

const DARSTELLUNGEN: { wert: Darstellung; text: string }[] = [
  { wert: 'auto', text: 'Automatisch' },
  { wert: 'hell', text: 'Hell' },
  { wert: 'dunkel', text: 'Dunkel' },
]

/** Alle Quellen einer Gruppe, jede nur einmal und mit der genauesten Angabe */
const gesammelt = (quellen: string[]) => {
  const einzeln = [...new Set(quellen.flatMap((q) => q.split('; ')))]
  return einzeln.filter((q) => !einzeln.some((andere) => andere.startsWith(`${q}, `))).join('; ')
}

/** Quellen wörtlich aus dem Regelwerk, geordnet nach der Stelle, an der sie gelten, passend zum Wirkstoff */
const quellenFuer = (wirkstoff: WirkstoffId) => [
  ...regelwerk.regeln.map((r) => ({ wofuer: `Regel ${r.id}`, quelle: regelQuelle(r.id, wirkstoff) })),
  { wofuer: 'Text zu Stufe 1', quelle: gesammelt([regelwerk.stufen[1].zusatzMitBeschwerden, regelwerk.stufen[1].zusatz].map((t) => t?.quelle ?? '')) },
  ...Object.entries(regelwerk.hinweise).map(([id, h]) => ({
    wofuer: id === 'allgemein' ? 'Allgemeine Hinweise' : `Hinweise bei ${beschwerdeName(id as BeschwerdeId)}`,
    quelle: gesammelt([...h.texte, ...(h.stattTipps ? [h.stattTipps] : [])].map((t) => t.quelle)),
  })),
  { wofuer: 'Hinweis zur Dosiserhöhung', quelle: regelwerk.texte.dosiserhoehung.quelle },
].filter((q) => q.quelle)

interface Props {
  daten: AppDaten
  sichern: (daten: AppDaten) => boolean
  loeschen: () => void
  beispielLaden: (wirkstoff: WirkstoffId) => void
  beispielEntfernen: () => void
  /** Springt direkt zum Feld für die Telefonnummer der Praxis */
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

export function Einstellungen({ daten, sichern, loeschen, beispielLaden, beispielEntfernen, zumTelefon }: Props) {
  const dosis = daten.dosen.at(-1)!
  const vorigeDosis = daten.dosen.at(-2)
  const e = daten.einstellungen
  const [vorname, setVorname] = useState(e.vorname ?? '')
  const [wirkstoff, setWirkstoff] = useState<WirkstoffId>(dosis.wirkstoff)
  const [mg, setMg] = useState<number | undefined>(dosis.mg)
  const [datum, setDatum] = useState(dosis.datum)
  const [praxisName, setPraxisName] = useState(e.praxisName ?? '')
  const [telefon, setTelefon] = useState(e.praxisTelefon)
  const [portal, setPortal] = useState(e.terminportal)
  const [video, setVideo] = useState(e.videosprechstunde)
  const [portalWahl, setPortalWahl] = useState<Buchungswahl>(buchungswahl(e, 'terminportal'))
  const [videoWahl, setVideoWahl] = useState<Buchungswahl>(buchungswahl(e, 'videosprechstunde'))
  const [tag, setTag] = useState(e.erinnerungTag)
  const [zeit, setZeit] = useState(e.erinnerungZeit)
  const [meldung, setMeldung] = useState<{ fehler: boolean; text: string } | null>(null)
  const [neuerWirkstoff, setNeuerWirkstoff] = useState<WirkstoffId | null>(null)
  const [frage, setFrage] = useState<'entfernen' | 'loeschen' | null>(null)
  const [beispiel, setBeispiel] = useState<WirkstoffId | null>(null)

  const telefonFeld = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!zumTelefon) return
    telefonFeld.current?.scrollIntoView({ block: 'center' })
    telefonFeld.current?.focus({ preventScroll: true })
  }, [zumTelefon])

  const gesenkt = vorigeDosis?.wirkstoff === wirkstoff && mg !== undefined && mg <= vorigeDosis.mg

  const absenden = (ereignis: FormEvent) => {
    ereignis.preventDefault()
    const fehler = (text: string) => setMeldung({ fehler: true, text })
    const praxisTelefon = pruefeTelefon(telefon)
    // Ein Link zählt nur, wenn er auch ausgewählt ist
    const terminportal = portalWahl === 'eigen' ? pruefeLink(portal) || null : (pruefeLink(portal) ?? '')
    const videosprechstunde = videoWahl === 'eigen' ? pruefeLink(video) || null : (pruefeLink(video) ?? '')
    if (mg === undefined) return fehler('Bitte wähle deine Dosisstufe aus.')
    if (!datum) return fehler('Bitte gib das Datum deiner letzten Dosisänderung an.')
    if (datum > heute()) return fehler('Bitte gib ein Datum an, das nicht in der Zukunft liegt.')
    if (vorigeDosis && datum < vorigeDosis.datum) return fehler('Das Datum darf nicht vor der vorherigen Dosisänderung liegen.')
    if (praxisTelefon === null) return fehler('Bitte schau noch einmal auf die Telefonnummer.')
    if (terminportal === null) return fehler('Bitte schau noch einmal auf den Link zur Terminbuchung.')
    if (videosprechstunde === null) return fehler('Bitte schau noch einmal auf den Link zur Videosprechstunde.')
    const neu: AppDaten = {
      ...daten,
      einstellungen: {
        ...e,
        vorname: vorname.trim(),
        praxisName: praxisName.trim(),
        praxisTelefon,
        terminportal,
        videosprechstunde,
        terminportalWahl: portalWahl,
        videosprechstundeWahl: videoWahl,
        erinnerungTag: tag,
        erinnerungZeit: zeit || '18:00',
      },
    }
    // Nur wenn die Dosis berichtigt wurde, gehen die Einträge seitdem mit
    const geaendert = wirkstoff !== dosis.wirkstoff || mg !== dosis.mg || datum !== dosis.datum
    const fruehestes = datum < dosis.datum ? datum : dosis.datum
    const dosen = [...daten.dosen.slice(0, -1), { wirkstoff, mg, datum }]
    const gespeichert = sichern(geaendert ? mitDosen(neu, dosen, (x) => x.datum > fruehestes || x.dosis.datum === dosis.datum) : neu)
    if (gespeichert) setMeldung({ fehler: false, text: 'Gespeichert.' })
  }

  return (
    <>
      <Titel>Einstellungen</Titel>
      <form onSubmit={absenden} onChange={() => setMeldung(null)} noValidate>
        <section className="karte">
          <h2>Deine Therapie</h2>
          <p className="neben">Hier berichtigst du deine aktuelle Angabe. Eine neue Dosis trägst du unter „Start“ ein.</p>
          <Auswahl
            frage="Wirkstoff"
            name="wirkstoff"
            optionen={regelwerk.wirkstoffe.map((w) => ({ wert: w.id, text: w.name }))}
            wert={wirkstoff}
            onChange={(w) => w !== wirkstoff && setNeuerWirkstoff(w)}
          />
          <Auswahl
            kompakt
            frage="Aktuelle Dosis"
            name="dosis"
            optionen={wirkstoffVon(wirkstoff).dosisstufenMg.map((m) => ({ wert: m, text: formatMg(m) }))}
            wert={mg}
            onChange={setMg}
          />
          <label className="feld">
            {gesenkt ? 'Datum der letzten Änderung' : 'Datum der letzten Erhöhung'}
            {!gesenkt && <span className="neben">Noch keine Erhöhung? Dann der Beginn deiner Therapie.</span>}
            <input type="date" value={datum} max={heute()} onChange={(x) => setDatum(x.target.value)} />
          </label>
        </section>

        <section className="karte">
          <h2>Deine Praxis</h2>
          <p className="neben">Alles hier ist freiwillig.</p>
          <label className="feld">
            Dein Vorname
            <input value={vorname} maxLength={30} autoComplete="given-name" onChange={(x) => setVorname(x.target.value)} />
          </label>
          <label className="feld">
            Name der Praxis
            <input value={praxisName} maxLength={60} autoComplete="off" onChange={(x) => setPraxisName(x.target.value)} />
          </label>
          <label className="feld">
            Telefonnummer der Praxis
            <input ref={telefonFeld} type="tel" value={telefon} onChange={(x) => setTelefon(x.target.value)} />
          </label>
          <Buchung art="terminportal" frage="Terminbuchung" wahl={portalWahl} setWahl={setPortalWahl} link={portal} setLink={setPortal} />
          <Buchung art="videosprechstunde" frage="Videosprechstunde" wahl={videoWahl} setWahl={setVideoWahl} link={video} setLink={setVideo} />
        </section>

        <section className="karte">
          <h2>Erinnerung</h2>
          <ErinnerungFelder tag={tag} setTag={setTag} zeit={zeit} setZeit={setZeit} />
        </section>

        {meldung && (
          <p className={meldung.fehler ? 'fehler' : 'erfolg'} role="alert">
            {meldung.text}
          </p>
        )}
        <button className="haupt">Speichern</button>
      </form>

      <section className="karte">
        <h2>Darstellung</h2>
        <Auswahl
          frage="Farben"
          name="darstellung"
          optionen={DARSTELLUNGEN}
          wert={e.darstellung ?? 'auto'}
          onChange={(darstellung) => sichern({ ...daten, einstellungen: { ...e, darstellung } })}
        />
        <label className="option schalter">
          <span>Begleiter anzeigen</span>
          <input
            type="checkbox"
            role="switch"
            checked={e.begleiter !== false}
            onChange={(x) => sichern({ ...daten, einstellungen: { ...e, begleiter: x.target.checked } })}
          />
        </label>
      </section>

      <section className="karte">
        <h2>Vorführung</h2>
        <p>{daten.beispiel ? 'Du siehst gerade Beispieldaten. Sie sind frei erfunden.' : 'Zeigt die App mit einem erfundenen Verlauf über mehrere Wochen.'}</p>
        {regelwerk.wirkstoffe.map((w) => (
          <button key={w.id} type="button" onClick={() => setBeispiel(w.id)}>
            <FlaskConical aria-hidden="true" />
            Beispiel {w.name}
          </button>
        ))}
        {daten.beispiel && (
          <button type="button" onClick={() => setFrage('entfernen')}>
            <Trash2 aria-hidden="true" />
            Beispieldaten entfernen
          </button>
        )}
      </section>

      <section className="karte">
        <h2>Über diese App</h2>
        <LogoMitSchriftzug />
        <p>Forschungsprototyp im Rahmen einer Masterarbeit an der Hochschule Mainz.</p>
        <p>{regelwerk.texte.keineBeratung}</p>
        <p className="neben">
          App-Version {version}, Regelwerk {regelwerk.version}
        </p>
        <Aufklappen titel="Datenschutz">
          <p>Alles, was du einträgst, bleibt nur auf diesem Gerät. Die App gibt nichts weiter. Es gibt kein Konto und kein Tracking.</p>
          <p>Den Bericht bekommt nur, wem du ihn selbst schickst. Löschst du die Browserdaten oder die App, sind deine Einträge weg.</p>
        </Aufklappen>
        <Aufklappen titel="Quellen">
          <ul className="neben">
            {quellenFuer(dosis.wirkstoff).map((q) => (
              <li key={q.wofuer}>
                {q.wofuer}: {q.quelle}
              </li>
            ))}
            <li>
              {regelwerk.texte.quelleBasch.quelle}: {regelwerk.texte.quelleBasch.text}
            </li>
          </ul>
        </Aufklappen>
        <Aufklappen titel="Doctolib und TeleClinic">
          <p>{regelwerk.texte.beispielanbieter}</p>
          <p>{regelwerk.texte.extern}</p>
        </Aufklappen>
      </section>

      <button type="button" className="gefahr" onClick={() => setFrage('loeschen')}>
        <Trash2 aria-hidden="true" />
        Alle Daten löschen
      </button>

      {neuerWirkstoff && (
        <Rueckfrage
          frage={`Wirkstoff auf ${wirkstoffVon(neuerWirkstoff).name} ändern?`}
          ja="Ändern"
          bestaetigt={() => {
            setWirkstoff(neuerWirkstoff)
            setMg(undefined)
            setNeuerWirkstoff(null)
          }}
          schliessen={() => setNeuerWirkstoff(null)}
        >
          <p>Damit berichtigst du deine aktuelle Angabe. Wähle danach deine Dosis neu aus und tippe auf „Speichern“.</p>
        </Rueckfrage>
      )}
      {beispiel && (
        <BeispielRueckfrage wirkstoff={beispiel} laden={beispielLaden} schliessen={() => setBeispiel(null)} />
      )}
      {frage === 'entfernen' && (
        <Rueckfrage frage="Beispieldaten entfernen?" ja="Entfernen" bestaetigt={beispielEntfernen} schliessen={() => setFrage(null)}>
          <p>Danach siehst du wieder deine eigenen Daten.</p>
        </Rueckfrage>
      )}
      {frage === 'loeschen' && (
        <Rueckfrage frage="Wirklich alle Daten löschen?" ja="Löschen" gefahr bestaetigt={loeschen} schliessen={() => setFrage(null)}>
          <p>Das lässt sich nicht rückgängig machen.{daten.beispiel && ' Auch deine eigenen Daten werden gelöscht.'}</p>
        </Rueckfrage>
      )}
    </>
  )
}
