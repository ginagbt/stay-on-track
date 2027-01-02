import { CalendarDays, Check, ChevronRight, ClipboardList, ClipboardPlus, FlaskConical, Lightbulb, Smile, Stethoscope, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AnbieterHinweis } from '../components/Anbieter'
import { Quelle, StufenAbzeichen, StufenSymbol, Titel } from '../components/Bausteine'
import { AuswahlFeld } from '../components/AuswahlFeld'
import { BeispielRueckfrage } from '../components/BeispielRueckfrage'
import { Begleiter, type Auftritt } from '../components/Begleiter'
import { KontaktWeg } from '../components/KontaktWeg'
import { Rueckfrage } from '../components/Rueckfrage'
import { Strecke } from '../components/Strecke'
import { auftrittGezeigt, naechsterAuftritt, startbildLaeuft } from '../logic/begleiter'
import { formatDatum, formatTag, heute, tageZwischen, wocheneintrag, wochennummer } from '../logic/datum'
import { tippFuerDich } from '../logic/einordnung'
import { bestaetigeAbklaerung, letzteErhoehung, mitEintrag, neuerEintrag, offeneWarnung } from '../logic/eintrag'
import { beschwerdeName, formatMg, regelwerk, wirkstoffVon } from '../logic/regelwerk'
import type { AppDaten, WirkstoffId } from '../logic/typen'

interface Props {
  daten: AppDaten
  sichern: (d: AppDaten) => boolean
  beispielLaden: (wirkstoff: WirkstoffId) => void
}

export function Start({ daten, sichern, beispielLaden }: Props) {
  const [geradeGespeichert, setGeradeGespeichert] = useState<string | null>(null)
  const [praxisOffen, setPraxisOffen] = useState(false)
  const [beispielOffen, setBeispielOffen] = useState(false)
  const [rueckfrageOffen, setRueckfrageOffen] = useState(false)
  const [auftritt, setAuftritt] = useState<{ art: Auftritt; nummer: number }>(() => ({ art: naechsterAuftritt(), nummer: 0 }))
  const [nachStartbild] = useState(startbildLaeuft)
  useEffect(auftrittGezeigt, [])
  const { einstellungen, eintraege } = daten
  const stichtag = heute()
  const dosis = daten.dosen.at(-1)!
  const erhoehung = letzteErhoehung(daten.dosen)
  const letzter = eintraege.at(-1)
  const { faellig, naechster } = wocheneintrag(letzter?.datum ?? null, einstellungen.erinnerungTag, stichtag)
  // Die Warnkarte bleibt bis zum nächsten Eintrag oder bis zur Bestätigung der Abklärung
  const warnung = offeneWarnung(daten)
  const warnzeichen = warnung !== undefined
  const abgeklaert = letzter?.stufe === 3 && !warnzeichen
  // Nach Stufe 3 geht es um sofortige Abklärung, nicht um einen Termin
  const praxisTitel = warnzeichen ? 'Praxis anrufen' : 'Arzttermin vereinbaren'
  const tipp = warnzeichen ? null : tippFuerDich(letzter, wochennummer(stichtag))

  const allesGut = () => {
    const eintrag = neuerEintrag(daten, {}, { W1: false, W2: false })
    if (sichern(mitEintrag(daten, eintrag))) {
      setGeradeGespeichert(eintrag.id)
      setAuftritt({ art: 'eintrag', nummer: auftritt.nummer + 1 })
    }
  }
  const bestaetigen = () => {
    if (sichern(bestaetigeAbklaerung(daten, warnung!.id))) setRueckfrageOffen(false)
  }
  const rueckgaengig = () => {
    if (sichern({ ...daten, eintraege: eintraege.filter((e) => e.id !== geradeGespeichert) })) {
      setGeradeGespeichert(null)
      setAuftritt({ art: null, nummer: auftritt.nummer + 1 })
    }
  }

  return (
    <>
      <header className="kopf">
        <div>
          <p className="neben">{formatTag(stichtag)}</p>
          <Titel>{einstellungen.vorname ? `Hallo ${einstellungen.vorname}` : 'Hallo'}</Titel>
        </div>
        {/* Neue Nummer = neuer Auftritt. Hängt nie von Stufe oder Beschwerden ab. */}
        {einstellungen.begleiter !== false && <Begleiter key={auftritt.nummer} auftritt={auftritt.art} nachStartbild={nachStartbild && auftritt.nummer === 0} />}
      </header>

      <section className="karte strecken-karte">
        <h2>Deine bisherigen Dosisstufen</h2>
        <p className="aktuelle-dosis">
          {wirkstoffVon(dosis.wirkstoff).name}, aktuelle Stufe
          <strong>{formatMg(dosis.mg)}</strong>
        </p>
        <Strecke dosen={daten.dosen} wirkstoff={dosis.wirkstoff} />
        {erhoehung !== dosis && <p>Diese Dosis gilt seit {formatDatum(dosis.datum)}</p>}
        <p>Tag {tageZwischen(erhoehung.datum, stichtag)} seit deiner letzten Erhöhung</p>
        <a className="knopf" href="#/dosis">
          Neue Dosis eintragen
        </a>
      </section>

      {abgeklaert && (
        <a className="karte zeile abgeklaert" href={`#/ergebnis/${letzter.id}`}>
          <StufenSymbol stufe={3} />
          <div>Letzter Eintrag: {regelwerk.stufen[3].name}, ärztlich abgeklärt</div>
          <ChevronRight className="pfeil" aria-hidden="true" />
        </a>
      )}

      {/* Nach Stufe 3 zählt nur die sofortige Abklärung: Warnkarte ganz oben, ohne Wochenstatus, Schnelleintrag und Tipp */}
      {warnzeichen ? (
        <section className="karte rand-3 warnkarte">
          <div className="zeile">
            <StufenSymbol stufe={3} gross />
            <h2>{regelwerk.stufen[3].name}</h2>
          </div>
          <p className="aussage">{regelwerk.stufen[3].text}</p>
          {regelwerk.stufen[3].kontakte.map((k) => (
            <KontaktWeg key={k} art={k} e={einstellungen} stufe={3} />
          ))}
          <button type="button" className="textknopf dezent" aria-haspopup="dialog" onClick={() => setRueckfrageOffen(true)}>
            Ich habe das abklären lassen
          </button>
        </section>
      ) : faellig || !letzter ? (
        <section className="karte zeile">
          <span className="icon-kreis bernstein">
            <CalendarDays aria-hidden="true" />
          </span>
          <div>
            <h2>Wocheneintrag fällig</h2>
            <p className="neben">Wie waren deine letzten 7 Tage?</p>
          </div>
        </section>
      ) : (
        <a className="karte zeile" href={`#/ergebnis/${letzter.id}`}>
          <span className="icon-kreis gruen">
            <Check aria-hidden="true" />
          </span>
          <div>
            <h2>Diese Woche erledigt</h2>
            <StufenAbzeichen stufe={letzter.stufe} />
            <p className="neben">Nächster Eintrag: <span className="zusammen">{formatTag(naechster)}</span></p>
          </div>
          <ChevronRight className="pfeil" aria-hidden="true" />
        </a>
      )}

      <div role="status">
        {geradeGespeichert && (
          <div className="rueckmeldung">
            <Smile aria-hidden="true" />
            <p>
              <strong>{regelwerk.texte.allesGut}</strong> Dein Eintrag ist gespeichert.
            </p>
            <button type="button" className="textknopf" onClick={rueckgaengig}>
              <Undo2 aria-hidden="true" />
              Rückgängig
            </button>
          </div>
        )}
      </div>
      {faellig && !warnzeichen && (
        <button type="button" className="haupt" onClick={allesGut}>
          <Smile aria-hidden="true" />
          Mir geht’s gut diese Woche
        </button>
      )}
      <a className="knopf" href="#/eintrag">
        <ClipboardPlus aria-hidden="true" />
        Beschwerden eintragen
      </a>
      {eintraege.length === 0 && !daten.beispiel && (
        <button type="button" className="textknopf dezent beispiel-link" aria-haspopup="dialog" onClick={() => setBeispielOffen(true)}>
          <FlaskConical aria-hidden="true" />
          Beispielverlauf ansehen
        </button>
      )}

      {tipp && (
        <section className="karte tipp">
          <h2>
            <Lightbulb aria-hidden="true" />
            Tipp für dich
          </h2>
          {tipp.id !== 'allgemein' && <p className="tipp-zu">Zu: {beschwerdeName(tipp.id)}</p>}
          <p>{tipp.text}</p>
          <Quelle>
            {regelwerk.texte.kennzeichnung}. {tipp.quelle}
          </Quelle>
        </section>
      )}

      <div className="kacheln">
        <button type="button" className="karte kachel" aria-haspopup="dialog" onClick={() => setPraxisOffen(true)}>
          <span className="icon-kreis">
            <Stethoscope aria-hidden="true" />
          </span>
          <strong>{praxisTitel}</strong>
        </button>
        <a className="karte kachel" href="#/verlauf">
          <span className="icon-kreis">
            <ClipboardList aria-hidden="true" />
          </span>
          <strong>Letzter Eintrag</strong>
          {letzter ? (
            <span className="neben kachel-datum">
              {formatDatum(letzter.datum)}
              <StufenSymbol stufe={letzter.stufe} />
              <span className="nur-vorlesen">{regelwerk.stufen[letzter.stufe].name}</span>
            </span>
          ) : (
            <span className="neben">Noch kein Eintrag</span>
          )}
        </a>
      </div>

      {rueckfrageOffen && (
        <Rueckfrage
          frage="Hast du die Beschwerden ärztlich abklären lassen?"
          ja="Ja"
          bestaetigt={bestaetigen}
          schliessen={() => setRueckfrageOffen(false)}
        />
      )}
      {beispielOffen && <BeispielRueckfrage wirkstoff={dosis.wirkstoff} laden={beispielLaden} schliessen={() => setBeispielOffen(false)} />}
      {praxisOffen && (
        <AuswahlFeld titel={praxisTitel} schliessen={() => setPraxisOffen(false)}>
          <KontaktWeg art="praxis" e={einstellungen} stufe={1} />
          {/* Nach Stufe 3 keine Online-Buchung */}
          {!warnzeichen && (
            <>
              <KontaktWeg art="terminportal" e={einstellungen} stufe={1} />
              <KontaktWeg art="videosprechstunde" e={einstellungen} stufe={1} />
              <AnbieterHinweis e={einstellungen} />
            </>
          )}
        </AuswahlFeld>
      )}
    </>
  )
}
