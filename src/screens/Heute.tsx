import { CalendarDays, Check, ChevronRight, ClipboardList, ClipboardPlus, Lightbulb, Phone, Smile, TrendingUp, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { AnbieterHinweis, AnbieterKnopf } from '../components/Anbieter'
import { AppSymbol, Aufklappen, StufenAbzeichen, Titel } from '../components/Bausteine'
import { KontaktWeg } from '../components/KontaktWeg'
import { Strecke } from '../components/Strecke'
import { formatTag, heute, naechsteEingabe, tageZwischen, wochennummer } from '../logic/datum'
import { neuerEintrag } from '../logic/eintrag'
import { telLink } from '../logic/kontakt'
import { formatMg, regelwerk, wirkstoffVon } from '../logic/regelwerk'
import type { AppDaten } from '../logic/typen'

export function Heute({ daten, sichern }: { daten: AppDaten; sichern: (d: AppDaten) => boolean }) {
  const [geradeGespeichert, setGeradeGespeichert] = useState<string | null>(null)
  const { einstellungen, eintraege } = daten
  const stichtag = heute()
  const dosis = daten.dosen.at(-1)!
  const letzter = eintraege.at(-1)
  const naechste = naechsteEingabe(letzter?.datum ?? null, einstellungen.erinnerungTag, stichtag)
  const faellig = naechste <= stichtag
  // Bei Stufe 2 und 3 wäre "Du bist auf Kurs" irreführend
  const aufKurs = !letzter || letzter.stufe === 1
  // Bei Stufe 3 zählt nur die sofortige Abklärung, also weder Tipps noch Online-Buchung
  const warnzeichen = letzter?.stufe === 3
  const tipps = regelwerk.hinweise.allgemein
  const tipp = tipps.texte[wochennummer(stichtag) % tipps.texte.length]

  const allesGut = () => {
    const eintrag = neuerEintrag(daten, {}, { W1: false, W2: false })
    if (sichern({ ...daten, eintraege: [...eintraege, eintrag] })) setGeradeGespeichert(eintrag.id)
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

      {faellig || !letzter ? (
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
            <p className="neben">Nächster Eintrag: <span className="zusammen">{formatTag(naechste)}</span></p>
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
      {/* Nach einem Eintrag am selben Tag ausgeblendet, damit nichts doppelt gespeichert wird */}
      {letzter?.datum !== stichtag && (
        <button type="button" className="haupt" onClick={allesGut}>
          <Smile aria-hidden="true" />
          Mir geht’s gut diese Woche
        </button>
      )}
      <a className="knopf" href="#/eintrag">
        <ClipboardPlus aria-hidden="true" />
        Beschwerden eintragen
      </a>

      {warnzeichen && (
        <section className="termine">
          <h2>{regelwerk.stufen[3].text}</h2>
          <p>In deinem letzten Eintrag hast du ein Warnzeichen angegeben. Ruf bitte direkt an, statt online einen Termin zu suchen.</p>
          {regelwerk.stufen[3].kontakte.map((k) => (
            <KontaktWeg key={k} art={k} e={einstellungen} stufe={3} />
          ))}
        </section>
      )}
      {!warnzeichen && (
        <section className="termine">
          <h2>Mit einer Ärztin oder einem Arzt sprechen</h2>
          <AnbieterKnopf art="terminportal" eigenerLink={einstellungen.terminportal} />
          <AnbieterKnopf art="videosprechstunde" eigenerLink={einstellungen.videosprechstunde} />
          <AnbieterHinweis />
        </section>
      )}

      {!warnzeichen && (
        <section className="karte tipp">
          <h2>
            <Lightbulb aria-hidden="true" />
            Tipp der Woche
          </h2>
          <p>{tipp}</p>
          <Aufklappen titel="Quelle">
            <p className="neben">
              {regelwerk.texte.kennzeichnung}. {tipps.quelle}
            </p>
          </Aufklappen>
        </section>
      )}

      <div className="kacheln">
        <a className="karte" href={einstellungen.praxisTelefon ? telLink(einstellungen.praxisTelefon) : '#/einstellungen'}>
          <Phone aria-hidden="true" />
          Meine Praxis
        </a>
        <a className="karte" href={letzter ? `#/ergebnis/${letzter.id}` : '#/verlauf'}>
          <ClipboardList aria-hidden="true" />
          Letzter Eintrag
        </a>
      </div>
    </>
  )
}
