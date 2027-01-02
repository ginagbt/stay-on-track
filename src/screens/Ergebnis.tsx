import { ArrowDown, ArrowDownToLine, ArrowRight, ArrowUp, ArrowUpFromLine, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { AnbieterHinweis } from '../components/Anbieter'
import { Aufklappen, BESCHWERDE_ICONS, Quelle, StufenSymbol, Titel } from '../components/Bausteine'
import { KontaktWeg } from '../components/KontaktWeg'
import { formatDatum } from '../logic/datum'
import { hinweiseAufteilen, hinweiseFuer, type EinzelHinweis } from '../logic/einordnung'
import { beschwerdeName, quellenzeile, regelwerk } from '../logic/regelwerk'
import type { Einstellungen, Eintrag } from '../logic/typen'
import { vergleiche, type Richtung } from '../logic/vergleich'

const PFEILE: Record<Richtung, LucideIcon> = {
  leichter: ArrowDown,
  gleich: ArrowRight,
  staerker: ArrowUp,
  neu: ArrowUpFromLine,
  weg: ArrowDownToLine,
}

/** Gruppiert nach Beschwerde, allgemeine Hinweise stehen getrennt am Ende */
function HinweisGruppen({ hinweise, mitQuellen }: { hinweise: EinzelHinweis[]; mitQuellen: boolean }) {
  const reihenfolge = [...regelwerk.beschwerden.map((b) => b.id), 'allgemein' as const]
  return reihenfolge.filter((id) => hinweise.some((h) => h.id === id)).map((id) => {
    const Icon = BESCHWERDE_ICONS[id]
    return (
      <div key={id} className="hinweise">
        <h3>
          <Icon aria-hidden="true" />
          {id === 'allgemein' ? 'Allgemein' : `Bei ${beschwerdeName(id)}`}
        </h3>
        <ul>
          {hinweise
            .filter((h) => h.id === id)
            .map((h) => (
              <li key={h.text}>
                {h.text}
                {mitQuellen && <small className="quelle">Quelle: {h.quelle}</small>}
              </li>
            ))}
        </ul>
      </div>
    )
  })
}

export function Ergebnis({ eintrag, vorheriger, einstellungen }: { eintrag: Eintrag; vorheriger?: Eintrag; einstellungen: Einstellungen }) {
  const [mitQuellen, setMitQuellen] = useState(false)
  const { stufe } = eintrag
  const text = regelwerk.stufen[stufe]
  const regel = regelwerk.regeln.find((r) => r.id === eintrag.regel)
  const bloecke = hinweiseFuer(stufe, eintrag.beschwerden)
  const { erste, weitere } = hinweiseAufteilen(bloecke)
  // Nach Stufe 3 zählt nur die Abklärung, dort kein Vergleich
  const vergleich = stufe === 3 ? [] : vergleiche(eintrag.beschwerden, vorheriger?.beschwerden)
  const ohneBeschwerden = Object.keys(eintrag.beschwerden).length === 0
  // Bei Stufe 2 steht dieselbe Aufforderung schon oben im Ergebnis. Ohne Beschwerden gibt es nichts, was anhalten kann.
  const zusatz = stufe === 2 || ohneBeschwerden ? null : text.zusatz

  const warum = regel && (
    <section className="karte schmal">
      <Aufklappen titel="Warum diese Einordnung?">
        <p>{regel.begruendung}</p>
        <p className="neben">
          Regel {regel.id}
          <br />
          {quellenzeile(regel.id, eintrag.dosis.wirkstoff)}
        </p>
      </Aufklappen>
    </section>
  )

  return (
    <>
      <section className={`karte ergebnis rand-${stufe}`}>
        <p className="neben">Eintrag vom {formatDatum(eintrag.datum)}</p>
        <StufenSymbol stufe={stufe} gross />
        <Titel>{text.name}</Titel>
        <p className="neben">Stufe {stufe} von 3</p>
        <p className="aussage">{(ohneBeschwerden && stufe === 1 && text.textOhneBeschwerden) || text.text}</p>
        {!ohneBeschwerden && text.zusatzMitBeschwerden && (
          <div className="ergebnis-zusatz">
            {text.zusatzMitBeschwerden.text}
            <Quelle>{text.zusatzMitBeschwerden.quelle}</Quelle>
          </div>
        )}
      </section>

      {/* Bei Stufe 3 kommen die Anrufknöpfe zuerst, die Begründung steht darunter */}
      {stufe !== 3 && warum}

      {vergleich.length > 0 && (
        <section className="karte">
          <h2>Im Vergleich zu deinem letzten Eintrag</h2>
          <ul className="vergleich">
            {vergleich.map(({ id, richtung, text }) => {
              const Pfeil = PFEILE[richtung]
              return (
                <li key={id}>
                  <Pfeil aria-hidden="true" />
                  {text}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {bloecke.map(({ id, stattTipps }) => {
        const Icon = BESCHWERDE_ICONS[id]
        return (
          stattTipps && (
            <div key={id} className="hinweis">
              <Icon aria-hidden="true" />
              <div>
                {stattTipps.text}
                <Quelle>{stattTipps.quelle}</Quelle>
              </div>
            </div>
          )
        )
      })}

      {erste.length > 0 && (
        <section className="karte">
          <div className="kopf-mit-quellen">
            <h2>Das kannst du selbst tun</h2>
            <button type="button" className="quelle-link" aria-expanded={mitQuellen} onClick={() => setMitQuellen(!mitQuellen)}>
              Quellen
            </button>
          </div>
          <p>{regelwerk.texte.tippsEinleitung}</p>
          <HinweisGruppen hinweise={erste} mitQuellen={mitQuellen} />
          {(weitere.length > 0 || zusatz) && (
            <Aufklappen titel="Weitere Hinweise">
              <HinweisGruppen hinweise={weitere} mitQuellen={mitQuellen} />
              {zusatz && (
                <p>
                  {zusatz.text}
                  {mitQuellen && <small className="quelle">Quelle: {zusatz.quelle}</small>}
                </p>
              )}
            </Aufklappen>
          )}
          <p className="neben">{regelwerk.texte.kennzeichnung}.</p>
        </section>
      )}

      <section className="kontakte" aria-label="Kontakt">
        {text.kontakte.map((k) => (
          <KontaktWeg key={k} art={k} e={einstellungen} stufe={stufe} />
        ))}
        {text.kontakte.includes('terminportal') && <AnbieterHinweis e={einstellungen} />}
      </section>

      <p className="hinweis">{regelwerk.texte.dosisSatz}</p>
      {stufe === 3 && warum}
      <a className={stufe === 1 ? 'knopf haupt' : 'knopf'} href="#/start">
        Fertig
      </a>
      <p className="neben">{regelwerk.texte.keineBeratung}</p>
    </>
  )
}
