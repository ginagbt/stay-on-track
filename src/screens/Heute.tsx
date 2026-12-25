import { Titel } from '../components/Bausteine'
import { formatDatum, heute, naechsteEingabe, tageZwischen, WOCHENTAGE, wochentag } from '../logic/datum'
import { formatMg, wirkstoffVon } from '../logic/regelwerk'
import type { AppDaten } from '../logic/typen'

export function Heute({ daten }: { daten: AppDaten }) {
  const stichtag = heute()
  const dosis = daten.dosen.at(-1)!
  const tage = tageZwischen(dosis.datum, stichtag)
  const { erinnerungTag, erinnerungZeit } = daten.einstellungen
  const faellig = naechsteEingabe(daten.eintraege.at(-1)?.datum ?? null, erinnerungTag, stichtag)

  return (
    <>
      <Titel>Heute</Titel>
      <section className="karte">
        <p className="tage">
          <strong>{tage}</strong> {tage === 1 ? 'Tag' : 'Tage'} seit der letzten Erhöhung
        </p>
        <p>
          {wirkstoffVon(dosis.wirkstoff).name} {formatMg(dosis.mg)}, seit {formatDatum(dosis.datum)}
        </p>
      </section>
      <section className={faellig <= stichtag ? 'karte faellig' : 'karte'}>
        <h2>Nächste Wocheneingabe</h2>
        <p>
          {faellig > stichtag
            ? `${WOCHENTAGE[wochentag(faellig)]}, ${formatDatum(faellig)}, ${erinnerungZeit} Uhr`
            : faellig === stichtag
              ? 'Heute fällig'
              : `Fällig seit ${formatDatum(faellig)}`}
        </p>
      </section>
      <a className="knopf haupt" href="#/eintrag">
        Beschwerden eintragen
      </a>
      <a className="knopf" href="#/dosis">
        Dosis erhöht
      </a>
      <p className="klein">Bei neuen oder starken Beschwerden können Sie jederzeit einen Eintrag machen.</p>
    </>
  )
}
