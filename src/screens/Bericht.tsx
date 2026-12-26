import { Printer, Share2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { Titel } from '../components/Bausteine'
import { dateiSpeichern } from '../logic/datei'
import { formatDatum, heute } from '../logic/datum'
import { formatMg, regelwerk, wirkstoffVon } from '../logic/regelwerk'
import type { AppDaten } from '../logic/typen'

const DATEI_STIL =
  'body{font:16px/1.5 system-ui,sans-serif;max-width:800px;margin:24px auto;padding:0 16px;color:#1c2826}' +
  'table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;padding:8px;border-bottom:1px solid #bcc7c3}'

export function Bericht({ daten }: { daten: AppDaten }) {
  const ref = useRef<HTMLDivElement>(null)
  const [meldung, setMeldung] = useState('')
  const { skalen } = regelwerk

  const teilen = async () => {
    // React hat alle Eingaben im Bericht schon sicher maskiert, daher kann der Inhalt direkt übernommen werden
    const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bericht</title><style>${DATEI_STIL}</style></head><body>${ref.current!.innerHTML}</body></html>`
    const datei = new File([html], `Bericht-${heute()}.html`, { type: 'text/html' })
    if (navigator.canShare?.({ files: [datei] })) {
      try {
        await navigator.share({ files: [datei], title: 'Bericht' })
        return
      } catch (fehler) {
        if ((fehler as Error).name === 'AbortError') return
        // Teilen nicht möglich: stattdessen als Datei speichern
      }
    }
    dateiSpeichern(datei)
    setMeldung(`Gespeichert als „${datei.name}“.`)
  }

  return (
    <>
      <div className="nicht-drucken">
        <Titel>Bericht</Titel>
        <p>Diese Übersicht kannst du deiner Praxis zeigen. Die App verschickt nichts von selbst. Du entscheidest, wer den Bericht bekommt.</p>
        <button className="haupt" onClick={teilen}>
          <Share2 aria-hidden="true" />
          Als Datei teilen
        </button>
        <button onClick={() => print()}>
          <Printer aria-hidden="true" />
          Drucken oder als PDF
        </button>
        <p role="status">{meldung}</p>
      </div>
      <div ref={ref} className="karte bericht">
        <h2>Verlauf der Beschwerden</h2>
        <p>Erstellt am {formatDatum(heute())} mit Stay on Track (Forschungsprototyp)</p>
        <h3>Wirkstoff und Dosisstufen</h3>
        <ul>
          {daten.dosen.map((d) => (
            <li key={d.datum}>
              {wirkstoffVon(d.wirkstoff).name} {formatMg(d.mg)}, seit {formatDatum(d.datum)}
            </li>
          ))}
        </ul>
        <h3>Einträge</h3>
        {daten.eintraege.length === 0 ? (
          <p>Noch keine Einträge.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Datum</th>
                <th>Beschwerden der letzten sieben Tage</th>
              </tr>
            </thead>
            <tbody>
              {daten.eintraege.map((e) => (
                <tr key={e.id}>
                  <td>
                    {formatDatum(e.datum)}
                    <br />
                    Tag {e.tageSeitErhoehung} nach Erhöhung
                  </td>
                  <td>
                    <strong>
                      Stufe {e.stufe}: {regelwerk.stufen[e.stufe].name}
                      {e.regel && ` (Regel ${e.regel})`}
                    </strong>
                    {e.abgeklaertAm && ` · ärztlich abgeklärt am ${formatDatum(e.abgeklaertAm)}`}
                    {regelwerk.beschwerden.map((b) => {
                      const w = e.beschwerden[b.id]
                      return (
                        w && (
                          <div key={b.id}>
                            {b.name}: Häufigkeit {skalen.haeufigkeit[w.haeufigkeit]}, Schwere {skalen.schwere[w.schwere]}, Beeinträchtigung{' '}
                            {skalen.beeintraechtigung[w.beeintraechtigung]}
                          </div>
                        )
                      )
                    })}
                    {Object.keys(e.beschwerden).length === 0 && <div>Keine Beschwerden</div>}
                    {regelwerk.warnzeichen
                      .filter((w) => e.warnzeichen[w.id])
                      .map((w) => (
                        <div key={w.id}>Mit Ja beantwortet: {w.frage}</div>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p>Die Stufen beruhen auf eigenen Angaben. Sie sind keine Diagnose und keine Empfehlung zur Dosis.</p>
      </div>
    </>
  )
}
