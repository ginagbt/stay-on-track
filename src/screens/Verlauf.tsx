import { StufenAbzeichen, Titel } from '../components/Bausteine'
import { dosisAm, Strecke } from '../components/Strecke'
import { Verlaufsbild } from '../components/Verlaufsbild'
import { formatDatum, tageZwischen } from '../logic/datum'
import { formatMg, regelwerk, wirkstoffVon } from '../logic/regelwerk'
import type { AppDaten, Dosis, Eintrag } from '../logic/typen'

export function Verlauf({ daten, sichern }: { daten: AppDaten; sichern: (d: AppDaten) => boolean }) {
  const { eintraege, dosen } = daten
  const vorgekommen = regelwerk.beschwerden.filter((b) => eintraege.some((e) => e.beschwerden[b.id]))
  const woche = (datum: string) => Math.floor(tageZwischen(dosen[0].datum, datum) / 7) + 1

  // Dosiserhöhungen und Einträge gemeinsam, das Neueste zuerst. Am selben Tag steht die Dosis unter dem Eintrag.
  const liste: { datum: string; eintrag?: Eintrag; dosis?: Dosis }[] = [
    ...dosen.map((dosis) => ({ datum: dosis.datum, dosis })),
    ...eintraege.map((eintrag) => ({ datum: eintrag.datum, eintrag })),
  ]
    .sort((a, b) => a.datum.localeCompare(b.datum))
    .reverse()

  const loesche = (e: Eintrag) => {
    if (confirm(`Eintrag vom ${formatDatum(e.datum)} löschen?`)) sichern({ ...daten, eintraege: eintraege.filter((x) => x.id !== e.id) })
  }

  return (
    <>
      <Titel>Verlauf</Titel>
      {regelwerk.wirkstoffe
        .filter((w) => dosen.some((d) => d.wirkstoff === w.id))
        .map((w) => (
          <section key={w.id} className="karte">
            <h2>Deine Strecke mit {w.name}</h2>
            <p className="neben">Dosisstufen in mg, darunter deine Einträge</p>
            <Strecke
              wirkstoff={w.id}
              aktuell={dosen.filter((d) => d.wirkstoff === w.id).at(-1)!.mg}
              eintraege={eintraege
                .map((eintrag) => ({ eintrag, dosis: dosisAm(dosen, eintrag.datum) }))
                .filter(({ dosis }) => dosis.wirkstoff === w.id)
                .map(({ eintrag, dosis }) => ({ eintrag, mg: dosis.mg }))}
            />
            {eintraege.length > 0 ? (
              <div className="legende">
                {([1, 2, 3] as const).map((s) => (
                  <StufenAbzeichen key={s} stufe={s} />
                ))}
              </div>
            ) : (
              <p>Hier erscheint nach deinem ersten Eintrag, wie es dir geht.</p>
            )}
          </section>
        ))}
      {vorgekommen.length > 0 && (
        <section className="karte">
          <h2>Schwere je Beschwerde</h2>
          <p className="neben">Gestrichelte Linie: Beginn einer Dosisstufe</p>
          {vorgekommen.map((b) => (
            <Verlaufsbild key={b.id} daten={daten} beschwerde={b.id} />
          ))}
        </section>
      )}
      <h2>Alle Einträge</h2>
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
            <li key={eintrag!.id} className="karte">
              <p className="neben">
                {formatDatum(datum)}
                {woche(datum) > 0 && `, Therapiewoche ${woche(datum)}`}
              </p>
              <StufenAbzeichen stufe={eintrag!.stufe} />
              {regelwerk.beschwerden.map((b) => {
                const w = eintrag!.beschwerden[b.id]
                return (
                  w && (
                    <p key={b.id}>
                      {b.name}: Schwere {regelwerk.skalen.schwere[w.schwere]}, Häufigkeit {regelwerk.skalen.haeufigkeit[w.haeufigkeit]}
                    </p>
                  )
                )
              })}
              {Object.keys(eintrag!.beschwerden).length === 0 && <p>Keine Beschwerden</p>}
              <div className="aktionen">
                <a href={`#/ergebnis/${eintrag!.id}`}>Ergebnis ansehen</a>
                <button type="button" className="textknopf" onClick={() => loesche(eintrag!)}>
                  Löschen
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
    </>
  )
}
