import { CalendarDays, Check, ChevronRight, ClipboardList, ClipboardPlus, Lightbulb, Phone, Smile, TrendingUp, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { AnbieterHinweis } from '../components/Anbieter'
import { AppSymbol, StufenAbzeichen, StufenSymbol, Titel } from '../components/Bausteine'
import { AuswahlFeld } from '../components/AuswahlFeld'
import { KontaktWeg } from '../components/KontaktWeg'
import { Strecke } from '../components/Strecke'
import { formatDatum, formatTag, heute, tageZwischen, wocheneintrag, wochennummer } from '../logic/datum'
import { bestaetigeAbklaerung, neuerEintrag } from '../logic/eintrag'
import { formatMg, regelwerk, wirkstoffVon } from '../logic/regelwerk'
import type { AppDaten } from '../logic/typen'

export function Heute({ daten, sichern }: { daten: AppDaten; sichern: (d: AppDaten) => boolean }) {
  const [geradeGespeichert, setGeradeGespeichert] = useState<string | null>(null)
  const [quelleOffen, setQuelleOffen] = useState(false)
  const [praxisOffen, setPraxisOffen] = useState(false)
  const [rueckfrageOffen, setRueckfrageOffen] = useState(false)
  const { einstellungen, eintraege } = daten
  const stichtag = heute()
  const dosis = daten.dosen.at(-1)!
  const letzter = eintraege.at(-1)
  const { faellig, naechster } = wocheneintrag(letzter?.datum ?? null, einstellungen.erinnerungTag, stichtag)
  // Bei Stufe 2 und 3 wäre "Du bist auf Kurs" irreführend
  const aufKurs = !letzter || letzter.stufe === 1
  // Die Warnkarte bleibt bis zum nächsten Eintrag oder bis zur Bestätigung der Abklärung
  const warnzeichen = letzter?.stufe === 3 && !letzter.abgeklaertAm
  const abgeklaert = letzter?.stufe === 3 && !warnzeichen
  const tipps = regelwerk.hinweise.allgemein
  const tipp = tipps.texte[wochennummer(stichtag) % tipps.texte.length]

  const allesGut = () => {
    const eintrag = neuerEintrag(daten, {}, { W1: false, W2: false })
    if (sichern({ ...daten, eintraege: [...eintraege, eintrag] })) setGeradeGespeichert(eintrag.id)
  }
  const bestaetigen = () => {
    if (sichern(bestaetigeAbklaerung(daten, letzter!.id))) setRueckfrageOffen(false)
  }
  const rueckgaengig = () => {
    if (sichern({ ...daten, eintraege: eintraege.filter((e) => e.id !== geradeGespeichert) })) setGeradeGespeichert(null)
  }

  return (
    <>
      <header className="kopf">
        <div>
          <p className="neben">{formatTag(stichtag)}</p>
          <Titel>{einstellungen.vorname ? `Hallo ${einstellungen.vorname}` : 'Hallo'}</Titel>
        </div>
        <AppSymbol />
      </header>

      <section className="karte strecken-karte" aria-label="Deine Strecke">
        <div className="strecken-kopf">
          <p>
            {wirkstoffVon(dosis.wirkstoff).name} · aktuelle Stufe
            <strong>{formatMg(dosis.mg)}</strong>
          </p>
          <a href="#/dosis">
            <TrendingUp aria-hidden="true" />
            Dosis erhöht
          </a>
        </div>
        <Strecke wirkstoff={dosis.wirkstoff} aktuell={dosis.mg} />
        <p>
          Tag {tageZwischen(dosis.datum, stichtag)} seit deiner letzten Erhöhung{aufKurs && ' · '}
          {aufKurs && <span className="zusammen">{regelwerk.texte.aufKurs}</span>}
        </p>
      </section>

      {abgeklaert && (
        <a className="karte zeile abgeklaert" href={`#/ergebnis/${letzter.id}`}>
          <StufenSymbol stufe={3} />
          <div>Letzter Eintrag: {regelwerk.stufen[3].name} · ärztlich abgeklärt</div>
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

      {!warnzeichen && (
        <section className="karte tipp">
          <h2>
            <Lightbulb aria-hidden="true" />
            Tipp der Woche
          </h2>
          <p>{tipp}</p>
          <button type="button" className="quelle-link" aria-expanded={quelleOffen} onClick={() => setQuelleOffen(!quelleOffen)}>
            Quelle
          </button>
          {quelleOffen && (
            <p className="neben">
              {regelwerk.texte.kennzeichnung}. {tipps.quelle}
            </p>
          )}
        </section>
      )}

      <div className="kacheln">
        <button type="button" className="karte kachel" aria-haspopup="dialog" onClick={() => setPraxisOffen(true)}>
          <span className="icon-kreis">
            <Phone aria-hidden="true" />
          </span>
          <strong>Meine Praxis</strong>
          <span className="neben">{warnzeichen ? 'Anrufen' : 'Anrufen, Termin, Video'}</span>
        </button>
        <a className="karte kachel" href="#/verlauf">
          <span className="icon-kreis">
            <ClipboardList aria-hidden="true" />
          </span>
          <strong>Letzter Eintrag</strong>
          <span className="neben">
            {letzter ? `${formatDatum(letzter.datum).slice(0, 6)} · ${regelwerk.stufen[letzter.stufe].name}` : 'Noch kein Eintrag'}
          </span>
        </a>
      </div>

      {rueckfrageOffen && (
        <AuswahlFeld titel="Hast du die Beschwerden ärztlich abklären lassen?" schliessen={() => setRueckfrageOffen(false)}>
          <div className="nebeneinander">
            <button type="button" onClick={() => setRueckfrageOffen(false)}>
              Abbrechen
            </button>
            <button type="button" className="haupt" onClick={bestaetigen}>
              Ja
            </button>
          </div>
        </AuswahlFeld>
      )}
      {praxisOffen && (
        <AuswahlFeld titel="Meine Praxis" schliessen={() => setPraxisOffen(false)}>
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
