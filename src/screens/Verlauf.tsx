import { ClipboardPlus, EllipsisVertical, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { AuswahlFeld } from '../components/AuswahlFeld'
import { StufenAbzeichen, Titel } from '../components/Bausteine'
import { Rueckfrage } from '../components/Rueckfrage'
import { dosisAm, Strecke } from '../components/Strecke'
import { Verlaufsbild } from '../components/Verlaufsbild'
import { formatDatum, tageZwischen } from '../logic/datum'
import { formatMg, regelwerk, wirkstoffVon } from '../logic/regelwerk'
import type { AppDaten, Dosis, Eintrag } from '../logic/typen'

export function Verlauf({ daten, sichern }: { daten: AppDaten; sichern: (d: AppDaten) => boolean }) {
  const { eintraege, dosen } = daten
  const [menue, setMenue] = useState<Eintrag | null>(null)
  const [loeschen, setLoeschen] = useState<Eintrag | null>(null)
  const vorgekommen = regelwerk.beschwerden.filter((b) => eintraege.some((e) => e.beschwerden[b.id]))
  const woche = (datum: string) => Math.floor(tageZwischen(dosen[0].datum, datum) / 7) + 1

  // Dosiserhöhungen und Einträge gemeinsam, das Neueste zuerst. Am selben Tag steht die Dosis unter dem Eintrag.
  const liste: { datum: string; eintrag?: Eintrag; dosis?: Dosis }[] = [
    ...dosen.map((dosis) => ({ datum: dosis.datum, dosis })),
    ...eintraege.map((eintrag) => ({ datum: eintrag.datum, eintrag })),
  ]
    .sort((a, b) => a.datum.localeCompare(b.datum))
    .reverse()

  const loesche = () => {
    if (sichern({ ...daten, eintraege: eintraege.filter((x) => x.id !== loeschen!.id) })) setLoeschen(null)
  }

  return (
    <>
      <Titel>Verlauf</Titel>
      {regelwerk.wirkstoffe
        .filter((w) => dosen.some((d) => d.wirkstoff === w.id))
        .map((w) => (
          <section key={w.id} className="karte strecken-karte">
            <h2>Deine bisherigen Dosisstufen</h2>
            <p>{w.name}, Angaben in mg, darunter deine Einträge</p>
            <Strecke
              dosen={dosen}
              wirkstoff={w.id}
              eintraege={eintraege
                .map((eintrag) => ({ eintrag, dosis: dosisAm(dosen, eintrag.datum) }))
                .filter(({ dosis }) => dosis.wirkstoff === w.id)
                .map(({ eintrag, dosis }) => ({ eintrag, mg: dosis.mg }))}
            />
            {eintraege.length > 0 && (
              <div className="legende">
                {([1, 2, 3] as const).map((s) => (
                  <StufenAbzeichen key={s} stufe={s} />
                ))}
              </div>
            )}
          </section>
        ))}
      {eintraege.length === 0 && (
        <section className="karte leer">
          <p>Hier siehst du bald, wie es dir geht.</p>
          <a className="knopf haupt" href="#/eintrag">
            <ClipboardPlus aria-hidden="true" />
            Ersten Eintrag machen
          </a>
        </section>
      )}
      {vorgekommen.length > 0 && (
        <section className="karte">
          <h2>Schwere je Beschwerde</h2>
          <p className="neben">Gestrichelte Linie: Beginn einer Dosisstufe</p>
          {vorgekommen.map((b) => (
            <Verlaufsbild key={b.id} daten={daten} beschwerde={b.id} />
          ))}
        </section>
      )}
      <h2>{eintraege.length > 0 ? 'Alle Einträge' : 'Deine Dosisstufen'}</h2>
      <ul className="liste">
        {liste.map(({ datum, eintrag, dosis }) =>
          dosis ? (
            <li key={`dosis-${datum}`} className="dosis-zeile">
              <strong>
                {wirkstoffVon(dosis.wirkstoff).name} {formatMg(dosis.mg)}
              </strong>{' '}
              seit {formatDatum(datum)}
            </li>
          ) : (
            <li key={eintrag!.id} className="karte eintrag-karte">
              <a href={`#/ergebnis/${eintrag!.id}`}>
                <span className="neben">
                  {formatDatum(datum)}
                  {woche(datum) > 0 && `, Therapiewoche ${woche(datum)}`}
                </span>
                <StufenAbzeichen stufe={eintrag!.stufe} />
                {regelwerk.beschwerden.map((b) => {
                  const w = eintrag!.beschwerden[b.id]
                  return (
                    w && (
                      <span key={b.id}>
                        {b.name}: Schwere {regelwerk.skalen.schwere[w.schwere]}, Häufigkeit {regelwerk.skalen.haeufigkeit[w.haeufigkeit]}
                      </span>
                    )
                  )
                })}
                {Object.keys(eintrag!.beschwerden).length === 0 && <span>Keine Beschwerden</span>}
                {eintrag!.sonstiges && <span>Sonstiges: {eintrag!.sonstiges}</span>}
                <span className="nur-vorlesen">Ergebnis ansehen</span>
              </a>
              <button type="button" className="icon-knopf" aria-haspopup="dialog" aria-label={`Menü zum Eintrag vom ${formatDatum(datum)}`} onClick={() => setMenue(eintrag!)}>
                <EllipsisVertical aria-hidden="true" />
              </button>
            </li>
          ),
        )}
      </ul>
      {menue && (
        <AuswahlFeld titel={`Eintrag vom ${formatDatum(menue.datum)}`} schliessen={() => setMenue(null)}>
          <a className="knopf" href={`#/ergebnis/${menue.id}`}>
            Ergebnis ansehen
          </a>
          <button
            type="button"
            className="gefahr"
            onClick={() => {
              setLoeschen(menue)
              setMenue(null)
            }}
          >
            <Trash2 aria-hidden="true" />
            Eintrag löschen
          </button>
        </AuswahlFeld>
      )}
      {loeschen && (
        <Rueckfrage frage={`Eintrag vom ${formatDatum(loeschen.datum)} löschen?`} ja="Löschen" gefahr bestaetigt={loesche} schliessen={() => setLoeschen(null)}>
          <p>Das lässt sich nicht rückgängig machen.</p>
        </Rueckfrage>
      )}
    </>
  )
}
