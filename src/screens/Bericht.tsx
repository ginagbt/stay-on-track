import { Printer, Share2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Titel } from '../components/Bausteine'
import { berichtDateiname, berichtInhalt } from '../logic/bericht'
import { dateiSpeichern } from '../logic/datei'
import type { AppDaten } from '../logic/typen'

const DATEI_STIL =
  'body{font:16px/1.5 system-ui,sans-serif;max-width:800px;margin:24px auto;padding:0 16px;color:#1c2826}' +
  'table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;padding:8px;border-bottom:1px solid #bcc7c3}.datum{white-space:nowrap}small{display:block}'

const ladePdf = () => import('../logic/pdf')

/** In der installierten App auf iPhone und iPad ist print() gesperrt. Nur dort gibt es navigator.standalone === true. */
const druckenMoeglich = () => (navigator as Navigator & { standalone?: boolean }).standalone !== true

export function Bericht({ daten }: { daten: AppDaten }) {
  const ref = useRef<HTMLDivElement>(null)
  const [meldung, setMeldung] = useState('')
  const [beschaeftigt, setBeschaeftigt] = useState(false)
  const inhalt = berichtInhalt(daten)

  // Vorab laden: Das Handy öffnet das Teilen-Menü nur unmittelbar nach dem Antippen
  useEffect(() => {
    ladePdf().catch(() => {})
  }, [])

  const erzeugeDatei = async () => {
    try {
      const { berichtPdf } = await ladePdf()
      return new File([berichtPdf(inhalt).output('blob')], berichtDateiname('pdf'), { type: 'application/pdf' })
    } catch {
      // Notlösung ohne PDF. React hat alle Eingaben im Bericht schon sicher maskiert, daher kann der Inhalt direkt übernommen werden
      const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bericht</title><style>${DATEI_STIL}</style></head><body>${ref.current!.innerHTML}</body></html>`
      return new File([html], berichtDateiname('html'), { type: 'text/html' })
    }
  }

  const teilen = async () => {
    setBeschaeftigt(true)
    setMeldung('')
    try {
      const datei = await erzeugeDatei()
      if (navigator.canShare?.({ files: [datei] })) {
        try {
          await navigator.share({ files: [datei] })
          return
        } catch (fehler) {
          if ((fehler as Error).name === 'AbortError') return
          // Teilen nicht möglich: stattdessen als Datei speichern
        }
      }
      dateiSpeichern(datei)
      setMeldung(`Gespeichert als „${datei.name}“.`)
    } finally {
      setBeschaeftigt(false)
    }
  }

  return (
    <>
      <div className="nicht-drucken">
        <Titel>Bericht</Titel>
        <p>Diese Übersicht kannst du deiner Praxis zeigen. Die App verschickt nichts von selbst. Du entscheidest, wer den Bericht bekommt.</p>
        <button type="button" className="haupt mit-hinweis" onClick={teilen} disabled={beschaeftigt}>
          <Share2 aria-hidden="true" />
          Bericht als PDF teilen
        </button>
        <p className="neben">Zum Drucken im Teilen-Menü auf Drucken tippen.</p>
        <p role="status">{meldung}</p>
        {druckenMoeglich() && (
          <button type="button" onClick={() => print()}>
            <Printer aria-hidden="true" />
            Drucken
          </button>
        )}
      </div>
      <div ref={ref} className="karte bericht">
        <h2>{inhalt.titel}</h2>
        <p>{inhalt.erstellt}</p>
        <p>{inhalt.anrede}</p>
        <p>{inhalt.einleitung}</p>
        <h3>Wirkstoff und Dosisstufen</h3>
        <ul>
          {inhalt.dosen.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
        <h3>Einträge</h3>
        {inhalt.eintraege.length === 0 ? (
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
              {inhalt.eintraege.map((e) => (
                <tr key={e.id}>
                  <td>
                    <span className="datum">{e.datum}</span>
                    <small>{e.tag}</small>
                    {e.nachgetragen && <small>{e.nachgetragen}</small>}
                  </td>
                  <td>
                    <strong>{e.stufe}</strong>
                    {e.abgeklaert && <div>{e.abgeklaert}</div>}
                    {e.zeilen.map((z) => (
                      <div key={z}>{z}</div>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p>{inhalt.hinweis}</p>
        <p>
          {inhalt.gruss.map((zeile) => (
            <span key={zeile} className="grusszeile">
              {zeile}
            </span>
          ))}
        </p>
      </div>
    </>
  )
}
