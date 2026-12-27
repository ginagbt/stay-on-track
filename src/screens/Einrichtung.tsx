import { Info } from 'lucide-react'
import { useState } from 'react'
import { gehe } from '../App'
import { Ablauf, Antworten, useSchritte } from '../components/Ablauf'
import { DosisHinweis, Titel } from '../components/Bausteine'
import { ErinnerungFelder } from '../components/Erinnerung'
import { Bildzeichen } from '../components/Logo'
import { heute } from '../logic/datum'
import { pruefeTelefon } from '../logic/kontakt'
import { formatMg, regelwerk, wirkstoffVon } from '../logic/regelwerk'
import { gibtUnlesbareDaten } from '../logic/speicher'
import type { AppDaten, WirkstoffId } from '../logic/typen'

/** Erster Start: eine Frage pro Bildschirm. Gespeichert wird erst am Ende. */
export function Einrichtung({ sichern }: { sichern: (daten: AppDaten) => boolean }) {
  const { nummer, rueckwaerts, weiter, zurueck, antworte } = useSchritte()
  const [wirkstoff, setWirkstoff] = useState<WirkstoffId>()
  const [mg, setMg] = useState<number>()
  const [datum, setDatum] = useState('')
  const [vorname, setVorname] = useState('')
  const [telefon, setTelefon] = useState('')
  const [tag, setTag] = useState(0)
  const [zeit, setZeit] = useState('18:00')
  const [fehler, setFehler] = useState('')

  const pruefeDatum = () => {
    if (!datum) return setFehler('Bitte gib das Datum deiner letzten Dosiserhöhung an.')
    if (datum > heute()) return setFehler('Bitte gib ein Datum an, das nicht in der Zukunft liegt.')
    weiter()
  }
  const pruefePraxis = () => (pruefeTelefon(telefon) === null ? setFehler('Bitte schau noch einmal auf die Telefonnummer.') : weiter())
  const ueberspringen = () => {
    setVorname('')
    setTelefon('')
    setFehler('')
    weiter()
  }
  const fertig = () => {
    const gespeichert = sichern({
      schema: 1,
      einstellungen: {
        vorname: vorname.trim(),
        praxisTelefon: pruefeTelefon(telefon) ?? '',
        terminportal: '',
        videosprechstunde: '',
        erinnerungTag: tag,
        erinnerungZeit: zeit || '18:00',
      },
      dosen: [{ wirkstoff: wirkstoff!, mg: mg!, datum }],
      eintraege: [],
    })
    if (gespeichert) gehe('start', true)
  }
  const meldung = fehler && (
    <p className="fehler" role="alert">
      {fehler}
    </p>
  )

  const schritte = [
    <>
      <Bildzeichen />
      <Titel>Willkommen bei Stay on Track</Titel>
      <p>Schön, dass du da bist. Hier hältst du Magen-Darm-Beschwerden während deiner Therapie fest. Ein paar Angaben, dann geht es los.</p>
      {gibtUnlesbareDaten() && (
        <p className="fehler">Deine bisherigen Daten ließen sich nicht lesen. Eine Kopie bleibt auf diesem Gerät, bis du alle Daten löschst.</p>
      )}
      <p className="hinweis">
        <Info aria-hidden="true" />
        <span>{regelwerk.texte.keineBeratung}</span>
      </p>
      <div className="fuss">
        <button type="button" className="haupt" onClick={weiter}>
          Weiter
        </button>
      </div>
    </>,
    <>
      <Titel>Welchen Wirkstoff bekommst du?</Titel>
      <Antworten
        optionen={regelwerk.wirkstoffe.map((w) => ({ wert: w.id, text: w.name }))}
        wert={wirkstoff}
        waehle={(w) =>
          antworte(() => {
            setWirkstoff(w)
            if (w !== wirkstoff) setMg(undefined)
          })
        }
      />
    </>,
    <>
      <p className="thema">{wirkstoff && wirkstoffVon(wirkstoff).name}</p>
      <Titel>Welche Dosisstufe hast du gerade?</Titel>
      <Antworten
        optionen={wirkstoff ? wirkstoffVon(wirkstoff).dosisstufenMg.map((m) => ({ wert: m, text: formatMg(m) })) : []}
        wert={mg}
        waehle={(m) => antworte(() => setMg(m))}
      />
    </>,
    <>
      <Titel>Wann wurde deine Dosis zuletzt erhöht?</Titel>
      <p className="neben">Noch keine Erhöhung? Dann der Beginn deiner Therapie.</p>
      <label className="feld">
        Datum
        <input
          type="date"
          value={datum}
          max={heute()}
          onChange={(x) => {
            setDatum(x.target.value)
            setFehler('')
          }}
        />
      </label>
      {datum && <DosisHinweis />}
      {meldung}
      <div className="fuss">
        <button type="button" className="haupt" onClick={pruefeDatum}>
          Weiter
        </button>
      </div>
    </>,
    <>
      <Titel>Du und deine Praxis</Titel>
      <p className="neben">Beides ist freiwillig und bleibt auf diesem Gerät.</p>
      <label className="feld">
        Wie dürfen wir dich nennen?
        <input value={vorname} maxLength={30} autoComplete="given-name" onChange={(x) => setVorname(x.target.value)} />
      </label>
      <label className="feld">
        Telefonnummer deiner Praxis
        <input
          type="tel"
          value={telefon}
          onChange={(x) => {
            setTelefon(x.target.value)
            setFehler('')
          }}
        />
      </label>
      {meldung}
      <div className="fuss">
        <button type="button" className="haupt" onClick={pruefePraxis}>
          Weiter
        </button>
        <button type="button" className="textknopf mittig" onClick={ueberspringen}>
          Überspringen
        </button>
      </div>
    </>,
    <>
      <Titel>Wann passt dir dein Wocheneintrag?</Titel>
      <p className="neben">Die Erinnerung ist freiwillig. Du kannst alles später ändern.</p>
      <ErinnerungFelder tag={tag} setTag={setTag} zeit={zeit} setZeit={setZeit} />
      <div className="fuss">
        <button type="button" className="haupt" onClick={fertig}>
          Los geht’s
        </button>
      </div>
    </>,
  ]

  return (
    <Ablauf
      nummer={nummer}
      gesamt={schritte.length}
      rueckwaerts={rueckwaerts}
      zurueck={
        nummer > 0
          ? () => {
              setFehler('')
              zurueck()
            }
          : undefined
      }
    >
      {schritte[nummer]}
    </Ablauf>
  )
}
